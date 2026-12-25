# Evolution API MOD 2.3.8.8 — homologação VPS

Status: aprovado em produção pelo solicitante (24-25/12/2026). Base: 2.3.8.7 (commit 440154d).

## Escopo (dois acréscimos validados)

| Item | Comportamento | Evidência da validação |
| --- | --- | --- |
| `sendList` com `singleSelect: true` | Envia `interactiveMessage` + botão `single_select` (formato moderno). Sem o campo, mantém o `listMessage` legado. Renderiza em celular recente; no Web/Desktop pode chegar vazio. | Lista recebida no aparelho com botão "Ver opções". |
| `sendMedia` com `viewOnce: true` | Envia envelope `viewOnceMessage` com `viewOnce: true` no nó interno (imagem/vídeo/áudio). Só o envelope chega como mídia comum. | Foto recebida como visualização única. |

Fora do escopo: view-once não é repassado ao Chatwoot (decisão do solicitante); `amount` no botão PIX foi testado e descartado (WhatsApp ignora; com valor usar BR Code).

## Não alterado

Validações, limites de botões (máx. 3; um PIX; carrossel sem PIX; `cta_copy` exige `thumbnailUrl`), S3/mídia, backports Chatwoot de 2.3.8.7.
