# Evolution API MOD 2.3.8.7 — homologação VPS

Status: candidato. Base aprovada: c8bd0ab0802ac9761e77f0a40d7365ebf09874e2 (2.3.8.6). Não promover main nem publicar tag de release nesta etapa.

## Escopo
| PR upstream | Adaptação |
| --- | --- |
| [2832](https://github.com/evolution-foundation/evolution-api/pull/2832) | ACK somente a partir do status numérico reconhecido; edição e poll mantêm webhook próprio; revogação não grava ACK fictício. |
| [2902](https://github.com/evolution-foundation/evolution-api/pull/2902) | Cópia API para Chatwoot e vínculo WAID/instância; retentativas 3/6/12 s sem bloquear o envio. |
| [2883](https://github.com/evolution-foundation/evolution-api/pull/2883) | PATCH de delivered/read/failed com credencial da própria instância; Meta inclui motivo quando disponível. |
| [2884](https://github.com/evolution-foundation/evolution-api/pull/2884) | Renderização de modelos, botões, respostas, native flow e carrossel; JSON inválido tolerado, PIX preservado. |
| [2895](https://github.com/evolution-foundation/evolution-api/pull/2895) | external_echo em texto/multipart de saída WAID; importação de saída sem vínculo conhecido. |
| [2850](https://github.com/evolution-foundation/evolution-api/pull/2850) | Preserva stanzaId e quotedMessage; busca de referência restrita à instância. |

Chatwoot 4.19.0: PATCH de status exige API inbox; veja app/controllers/api/v1/accounts/conversations/messages_controller.rb e app/services/messages/status_update_service.rb na tag v4.19.0. Correção limitada à integração; nenhuma migração ou alteração da dependência Baileys prevista.

## G0 — preparação e build
- Fazer backup de configuração e bancos, inventariar imagem/digest atual, service spec, estado do sweeper e volumes. Não remover nem recriar volumes ou alterar versão do MinIO.
- Em clone separado, git fetch origin; git checkout homolog; git pull --ff-only origin homolog; git rev-parse HEAD; comparar SHA entregue.
- docker build --pull -t evolution-api:2.3.8.7-homolog-$(git rev-parse --short HEAD) evolution-api-2.3.8.7
- Conferir docker image inspect da tag local: Config.Labels.version e org.opencontainers.image.version devem indicar 2.3.8.7. Dockerfile executa geração Prisma, npm test e npm run build. Guardar log completo. Se Swarm requer registro, usar registry de homologação autorizado e SHA imutável, ou solicitar autorização antes de publicar. Não usar tag main/versionada. Não modificar stack de produção.
- Em EasyPanel de homologação usar os mesmos parâmetros, dados isolados, S3 habilitado e zeroDowntime=false. Verificar /health ou endpoint raiz, conexão WA, Chatwoot e logs. Se não há ambiente separado, parar e pedir autorização para janela/rollback.

## G1 — matriz real de ensaios (duas instâncias/inboxes e contas se possível)
| ID | Ensaio | Evidência esperada |
| --- | --- | --- |
| C01 | Envio API texto + mídia, saída pelo aparelho e WhatsApp Web | Uma cópia por WAID, IDs Chatwoot persistidos, external_echo, sem loop. |
| C02 | Envio pelo operador Chatwoot | Uma mensagem WA, sem cópia, avatar humano, IDs vinculados. |
| C03 | Entrega e leitura reais, ACK sem status, erro real controlado | Ticks delivered/read, nenhum ACK fabricado; falha marcada quando evento disponível; atraso de vínculo e read antes de delivered. |
| C04 | Botões quick reply, CTA, template, respostas e carrossel | Texto e rótulos no CRM, JSON inválido não interrompe fluxo. |
| C05 | PIX (chave telefone, e-mail, EVP) e listas | Conteúdo e chave corretos, botão real no WA, sem duplicar WAID. |
| C06 | Resposta citada texto/mídia nos dois sentidos | Referência correta; colisão simulada de key.id em outra instância não cruza inbox. |
| C07 | Editar, apagar, votação | Webhooks preservados; sem ACK artificial. |
| C08 | Entrada/saída imagem, áudio, vídeo, sticker, documento com/sem legenda e status | Media + objeto MinIO + mediaUrl + Chatwoot anexo; sweeper suspenso somente na homologação. |
| C09 | Reinício e indisponibilidade temporária do CRM | Envio API não travado, erros visíveis, sem retentativa infinita, recuperação e ausência de duplicações. |
| C10 | Histórico (quando habilitado) e integração Hermes | Echo somente cópias externas; fluxo humano/autônomo intacto, sem resposta duplicada. |

Guardar timestamps, WAID, IDs, SQL sem dados pessoais, códigos HTTP, screenshots de ticks/replies e logs; mínimo 3 repetições por caso, registrar falhas, briefing parcial após G0/G1 e parecer final. Não divulgar tokens ou URLs pré-assinadas. Em falha, interromper, restaurar imagem/digest anterior e reativar sweeper se antes ativo. Promoção exclusivamente após aprovação explícita.

## Limitações de escopo
Retries em memória terminam após ~21 s; não há fila durável nova. Não reclassificar registros já presentes no Chatwoot. Atribuição de histórico sem vínculo usa heurística fromMe, não comprova autor humano. A API de status do CRM deve ser ensaiada em tempo real; este documento não equivale à aprovação de produção.
