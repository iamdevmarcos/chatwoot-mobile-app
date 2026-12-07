import { COLOR_SIDEBAR } from '@/theme/brandColors';

import { Assignee, ChannelId, LabelId } from './inboxCatalog';

export type PreviewKind = 'text' | 'photo';

export interface MockConversation {
  id: string;
  title: string;
  preview: string;
  timeLabel: string;
  unreadCount: number;
  initials: string;
  avatarColor: string;
  hasStatusRing: boolean;
  previewKind: PreviewKind;
  assignee: Assignee;
  unattended: boolean;
  channelId: ChannelId;
  labelId: LabelId | null;
}

const RED = '#E5484D';
const FOREST = COLOR_SIDEBAR;
const VIOLET = '#6D37FF';
const BLUE = '#228BE6';
const INK = '#0C0C0C';
const ORANGE = '#FF7A00';
const TEAL = '#0E5A52';

export const MOCK_CONVERSATIONS: MockConversation[] = [
  {
    id: '101',
    title: 'Loja Norte',
    preview:
      'Depósito recebido. Olá, a Loja Norte enviou um crédito para sua carteira. Toque para ver o comprovante.',
    timeLabel: '09:38',
    unreadCount: 0,
    initials: 'LN',
    avatarColor: RED,
    hasStatusRing: false,
    previewKind: 'text',
    assignee: 'unassigned',
    unattended: true,
    channelId: 'instagram',
    labelId: 'acompanhar',
  },
  {
    id: '102',
    title: 'Carlos Lima',
    preview: 'Consegue olhar o pedido de hoje?',
    timeLabel: 'Ontem',
    unreadCount: 2,
    initials: 'CL',
    avatarColor: FOREST,
    hasStatusRing: true,
    previewKind: 'text',
    assignee: 'mine',
    unattended: false,
    channelId: 'comercial',
    labelId: 'cliente',
  },
  {
    id: '103',
    title: 'cria.chat',
    preview:
      'Olá, pensei que você gostaria de saber sobre as novas conversas quentes que separei hoje.',
    timeLabel: '19/11/26',
    unreadCount: 1,
    initials: 'ia',
    avatarColor: VIOLET,
    hasStatusRing: false,
    previewKind: 'text',
    assignee: 'unassigned',
    unattended: true,
    channelId: 'auth',
    labelId: null,
  },
  {
    id: '104',
    title: 'Oficina Sul',
    preview:
      'Olá, Maison! O cadastro do anúncio do seu veículo, iniciado em 15/11/2026, está salvo.',
    timeLabel: '15/11/26',
    unreadCount: 0,
    initials: 'OS',
    avatarColor: RED,
    hasStatusRing: false,
    previewKind: 'photo',
    assignee: 'mine',
    unattended: false,
    channelId: 'comercial-us',
    labelId: 'lead',
  },
  {
    id: '105',
    title: 'Atendimento 2FA',
    preview: 'Seu código de verificação é 842966. Para sua segurança, não o compartilhe.',
    timeLabel: '14/11/26',
    unreadCount: 1,
    initials: 'A2',
    avatarColor: '#C9251B',
    hasStatusRing: false,
    previewKind: 'text',
    assignee: 'unassigned',
    unattended: true,
    channelId: 'auth',
    labelId: null,
  },
  {
    id: '106',
    title: 'Facebook',
    preview:
      'Did you just add a phone number? Hi Garage, someone just added the phone number +55...',
    timeLabel: '14/11/26',
    unreadCount: 0,
    initials: 'f',
    avatarColor: BLUE,
    hasStatusRing: false,
    previewKind: 'text',
    assignee: 'unassigned',
    unattended: false,
    channelId: 'facebook',
    labelId: 'curioso',
  },
  {
    id: '107',
    title: 'Instagram',
    preview:
      '628407 is your verification code. Enter this code in the Instagram app to verify your account.',
    timeLabel: '14/11/26',
    unreadCount: 0,
    initials: 'ig',
    avatarColor: '#C13584',
    hasStatusRing: false,
    previewKind: 'text',
    assignee: 'mine',
    unattended: false,
    channelId: 'instagram',
    labelId: 'cliente',
  },
  {
    id: '108',
    title: 'Canal da loja',
    preview:
      'Manda uma foto para o cria.chat responder mais rápido. Seja vitrine, pedido ou dúvida do cliente.',
    timeLabel: '14/11/26',
    unreadCount: 0,
    initials: 'CL',
    avatarColor: FOREST,
    hasStatusRing: false,
    previewKind: 'photo',
    assignee: 'unassigned',
    unattended: true,
    channelId: 'comercial',
    labelId: 'acompanhar',
  },
  {
    id: '109',
    title: 'Marina Costa',
    preview: 'Pode separar dois do modelo preto? Se tiver na cor areia, leva os dois hoje ainda.',
    timeLabel: '13/11/26',
    unreadCount: 0,
    initials: 'MC',
    avatarColor: TEAL,
    hasStatusRing: false,
    previewKind: 'text',
    assignee: 'mine',
    unattended: false,
    channelId: 'email',
    labelId: 'comunidade-rh',
  },
  {
    id: '110',
    title: 'Lucas Almeida',
    preview: 'Fechado. Te envio o pix agora e passo aí no fim da tarde para retirar.',
    timeLabel: '12/11/26',
    unreadCount: 3,
    initials: 'LA',
    avatarColor: INK,
    hasStatusRing: false,
    previewKind: 'text',
    assignee: 'unassigned',
    unattended: false,
    channelId: 'facebook-organico',
    labelId: 'lead',
  },
  {
    id: '111',
    title: 'Ana Ribeiro',
    preview: 'Qual o prazo para o Rio? O cliente quer receber antes do fim de semana.',
    timeLabel: '11/11/26',
    unreadCount: 0,
    initials: 'AR',
    avatarColor: ORANGE,
    hasStatusRing: true,
    previewKind: 'text',
    assignee: 'mine',
    unattended: false,
    channelId: 'comercial-us',
    labelId: 'curioso',
  },
];
