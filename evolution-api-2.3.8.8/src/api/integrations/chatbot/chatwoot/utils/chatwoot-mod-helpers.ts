// Pure rendering and delivery helpers shared by the Chatwoot bridge.
export function chatwootDeliveryStatus(value?: string | null): 'delivered' | 'read' | 'failed' | undefined {
  switch (value?.toUpperCase()) {
    case 'DELIVERY_ACK': case 'DELIVERED': return 'delivered';
    case 'READ': case 'PLAYED': return 'read';
    case 'ERROR': case 'FAILED': return 'failed';
    default: return undefined;
  }
}

export function echoAttributes(type?: string, sourceId?: string): Record<string, boolean> {
  return type === 'outgoing' && sourceId?.startsWith('WAID:') ? { external_echo: true } : {};
}

export async function retryUntilFound<T>(find: () => Promise<T>, waits = [3000, 6000, 12000]): Promise<T> {
  let result = await find();
  for (const wait of waits) {
    if (result) break;
    await new Promise((resolve) => setTimeout(resolve, wait));
    result = await find();
  }
  return result;
}

function json(value: unknown): Record<string, any> {
  try {
    const parsed = typeof value === 'string' ? JSON.parse(value) : null;
    return parsed && typeof parsed === 'object' && !Array.isArray(parsed) ? parsed : {};
  } catch { return {}; }
}

function text(value: unknown): string | undefined {
  return typeof value === 'string' && value.trim() ? value : undefined;
}

function layout(header: unknown, body: unknown, footer: unknown, labels: unknown[]): string | undefined {
  const parts = [text(header) && `*${header}*`, text(body), text(footer) && `_${footer}_`].filter(Boolean);
  const buttons = labels.map(text).filter(Boolean).map(label => `↩ *${label}*`);
  if (buttons.length) parts.push(['---', ...buttons].join('\n'));
  return parts.join('\n\n') || undefined;
}

function interactive(node: any): string | undefined {
  if (!node) return undefined;
  const buttons = Array.isArray(node.nativeFlowMessage?.buttons) ? node.nativeFlowMessage.buttons : [];
  const pixTexts: string[] = [];
  const labels = buttons.map(button => {
    const params = json(button?.buttonParamsJson);
    const payment = Array.isArray(params.payment_settings) && params.payment_settings.find((p: any) => p?.type === 'pix_static_code');
    const pix = payment && payment.pix_static_code;
    if (button?.name === 'payment_info' && text(pix?.key)) {
      const type = ({ EVP: 'Chave Aleatória', EMAIL: 'E-mail', PHONE: 'Telefone' } as Record<string, string>)[pix.key_type] || pix.key_type;
      const key = pix.key_type === 'PHONE' ? pix.key.replace(/^\+55/, '') : pix.key;
      pixTexts.push(`*${pix.merchant_name || 'PIX'}*\nChave PIX: ${key} (${type || 'PIX'})`);
      return undefined;
    }
    return text(params.display_text) || text(params.title) || text(button?.name);
  });
  const cards = Array.isArray(node.carouselMessage?.cards) ? node.carouselMessage.cards : [];
  return [...pixTexts, layout(node.header?.title, node.body?.text, node.footer?.text, labels),
    ...cards.map((card: any) => layout(card?.header?.title, card?.body?.text, card?.footer?.text,
      (Array.isArray(card?.nativeFlowMessage?.buttons) ? card.nativeFlowMessage.buttons : []).map((button: any) => {
        const params = json(button?.buttonParamsJson);
        return text(params.display_text) || text(params.title) || text(button?.name);
      })))].filter(Boolean).join('\n\n') || undefined;
}

export function renderInteractive(msg: any): string | undefined {
  if (!msg) return undefined;
  const node = msg.interactiveMessage;
  if (node) return interactive(node);
  const template = msg.templateMessage;
  if (template) {
    const h = template.hydratedTemplate ?? template.hydratedFourRowTemplate;
    return interactive(template.interactiveMessageTemplate) ?? layout(h?.hydratedTitleText, h?.hydratedContentText,
      h?.hydratedFooterText, (Array.isArray(h?.hydratedButtons) ? h.hydratedButtons : []).map((button: any) =>
        (button?.quickReplyButton ?? button?.urlButton ?? button?.callButton)?.displayText));
  }
  const buttons = msg.buttonsMessage;
  if (buttons) return layout(buttons.text, buttons.contentText, buttons.footerText,
    (Array.isArray(buttons.buttons) ? buttons.buttons : []).map((button: any) => button?.buttonText?.displayText));
  const reply = msg.templateButtonReplyMessage;
  if (reply) return text(reply.selectedDisplayText) || text(reply.selectedId);
  const response = msg.buttonsResponseMessage;
  if (response) return text(response.selectedDisplayText) || text(response.selectedButtonId);
  const flow = msg.interactiveResponseMessage;
  if (flow) {
    const params = json(flow.nativeFlowResponseMessage?.paramsJson);
    return text(params.display_text) || text(params.title) || text(params.id) || text(flow.body?.text) || text(flow.nativeFlowResponseMessage?.name);
  }
  for (const wrapper of ['viewOnceMessage', 'viewOnceMessageV2', 'viewOnceMessageV2Extension', 'ephemeralMessage']) {
    if (msg[wrapper]?.message) {
      const rendered = renderInteractive(msg[wrapper].message);
      if (rendered) return rendered;
    }
  }
  return undefined;
}
