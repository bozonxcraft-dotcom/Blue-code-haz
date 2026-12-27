import type {QrKind, QrState} from './storage';

function escapeWifiField(value: string): string {
  return value.replace(/([\\;,:""])/g, '\\$1');
}

export function buildQrPayload(state: QrState): string {
  switch (state.kind) {
    case 'text':
      return state.text.trim();
    case 'wifi': {
      const ssid = state.wifiSsid.trim();
      if (!ssid) return '';
      const pass = state.wifiSecurity === 'nopass' ? '' : escapeWifiField(state.wifiPassword);
      return `WIFI:T:${state.wifiSecurity};S:${escapeWifiField(ssid)};P:${pass};;`;
    }
    case 'email': {
      const to = state.emailTo.trim();
      if (!to) return '';
      const params = new URLSearchParams();
      if (state.emailSubject.trim()) params.set('subject', state.emailSubject.trim());
      if (state.emailBody.trim()) params.set('body', state.emailBody.trim());
      const query = params.toString();
      return query ? `mailto:${to}?${query}` : `mailto:${to}`;
    }
    case 'phone': {
      const phone = state.phone.replace(/[^\d+]/g, '');
      return phone ? `tel:${phone}` : '';
    }
    case 'whatsapp': {
      const digits = state.waPhone.replace(/\D/g, '');
      if (!digits) return '';
      const msg = state.waMessage.trim();
      return msg ? `https://wa.me/${digits}?text=${encodeURIComponent(msg)}` : `https://wa.me/${digits}`;
    }
  }
}

export function qrKindLabel(kind: QrKind): string {
  switch (kind) {
    case 'text':
      return 'Texto o enlace';
    case 'wifi':
      return 'Wi-Fi';
    case 'email':
      return 'Correo';
    case 'phone':
      return 'Teléfono';
    case 'whatsapp':
      return 'WhatsApp';
  }
}

export const QR_COLOR_PRESETS = [
  {name: 'Azul océano', value: '#0F3F8C'},
  {name: 'Tinta oscura', value: '#0F172A'},
  {name: 'Azul noche', value: '#1B3A5C'},
  {name: 'Verde bosque', value: '#0F5243'},
] as const;

export const QR_BG_PRESETS = [
  {name: 'Blanco puro', value: '#FFFFFF'},
  {name: 'Azul hielo', value: '#EDF4FC'},
] as const;

export function makeQrLabel(state: QrState): string {
  switch (state.kind) {
    case 'text':
      return state.text.trim().slice(0, 42) || 'QR de texto';
    case 'wifi':
      return `Wi-Fi · ${state.wifiSsid.trim() || 'Red'}`;
    case 'email':
      return `Correo · ${state.emailTo.trim() || 'Destinatario'}`;
    case 'phone':
      return `Tel · ${state.phone.trim() || 'Número'}`;
    case 'whatsapp':
      return `WhatsApp · ${state.waPhone.trim() || 'Número'}`;
  }
}
