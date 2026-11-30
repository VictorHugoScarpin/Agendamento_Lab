import { Injectable, Logger } from '@nestjs/common';

/**
 * Envio de avisos por e-mail (Resend) e WhatsApp (API Cloud da Meta).
 * Sem as chaves no .env, as mensagens só aparecem no log — bom para desenvolvimento.
 */
@Injectable()
export class NotificacoesService {
  private readonly log = new Logger('Notificacoes');

  async email(para: string, assunto: string, texto: string): Promise<void> {
    const chave = process.env.RESEND_API_KEY;
    if (!chave) {
      this.log.log(`[e-mail simulado] para=${para} | ${assunto} | ${texto}`);
      return;
    }
    try {
      const resp = await fetch('https://api.resend.com/emails', {
        method: 'POST',
        headers: { Authorization: `Bearer ${chave}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({ from: process.env.EMAIL_REMETENTE ?? 'SGL <nao-responda@sgl.app>', to: [para], subject: assunto, text: texto }),
      });
      if (!resp.ok) this.log.warn(`Falha ao enviar e-mail (${resp.status}): ${await resp.text()}`);
    } catch (e) {
      this.log.warn(`Falha ao enviar e-mail: ${(e as Error).message}`);
    }
  }

  async whatsapp(telefone: string | null | undefined, texto: string): Promise<boolean> {
    if (!telefone) {
      this.log.warn('WhatsApp não enviado: destinatário sem telefone cadastrado.');
      return false;
    }
    const token = process.env.WHATSAPP_TOKEN;
    const phoneId = process.env.WHATSAPP_PHONE_ID;
    if (!token || !phoneId) {
      this.log.log(`[whatsapp simulado] para=${telefone} | ${texto}`);
      return true;
    }
    try {
      const resp = await fetch(`https://graph.facebook.com/v21.0/${phoneId}/messages`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({ messaging_product: 'whatsapp', to: telefone, type: 'text', text: { body: texto } }),
      });
      if (!resp.ok) {
        this.log.warn(`Falha no WhatsApp (${resp.status}): ${await resp.text()}`);
        return false;
      }
      return true;
    } catch (e) {
      this.log.warn(`Falha no WhatsApp: ${(e as Error).message}`);
      return false;
    }
  }
}
