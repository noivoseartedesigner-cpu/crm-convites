import type { Sale, Payment } from '@/types/database'
import { formatCurrency, formatDate } from './formatters'
import { calcSaleFinancials } from './calculations'

// =============================================
// MENSAGENS PRONTAS PARA COPIAR
// =============================================

export interface ReadyMessage {
  id: string
  label: string
  description: string
  getText: (sale: Sale, payments: Payment[]) => string
}

export const READY_MESSAGES: ReadyMessage[] = [
  {
    id: 'cobrar_dados',
    label: 'Cobrar dados pendentes',
    description: 'Lembrar cliente de enviar informações',
    getText: (sale) =>
      `Oi, tudo bem? Passando para te lembrar que ainda preciso das informações do convite para dar andamento na produção do seu convite de *${sale.event_name}*. 😊`,
  },
  {
    id: 'enviar_previa',
    label: 'Enviar prévia',
    description: 'Notificar que a prévia ficou pronta',
    getText: (sale) =>
      `Oi! Finalizei a primeira prévia do seu convite de *${sale.event_name}*. 🎉\n\nDá uma olhadinha e me fala se deseja algum ajuste!`,
  },
  {
    id: 'cobrar_restante',
    label: 'Cobrar restante',
    description: 'Solicitar pagamento do saldo',
    getText: (sale, payments) => {
      const { remaining } = calcSaleFinancials(sale, payments)
      return `Oi! Seu convite de *${sale.event_name}* foi aprovado e já está pronto para entrega final. 🥳\n\nFica pendente apenas o restante de *${formatCurrency(remaining)}* para finalizarmos o envio. Pode me pagar via Pix assim que conseguir!`
    },
  },
  {
    id: 'cliente_sumido',
    label: 'Cliente sumido',
    description: 'Retomar contato com cliente sem resposta',
    getText: (sale) => {
      const deadline = sale.deadline ? formatDate(sale.deadline) : '[data]'
      return `Oi, tudo bem? Estou passando para saber se ainda deseja seguir com o convite de *${sale.event_name}*. 😊\n\nComo já tivemos a entrada, consigo manter seu pedido em aberto até *${deadline}*.`
    },
  },
  {
    id: 'finalizacao',
    label: 'Finalização',
    description: 'Confirmar pagamento e avisar envio',
    getText: (sale) =>
      `Pagamento confirmado! ✅\n\nVou finalizar e te enviar o convite de *${sale.event_name}* agora. Obrigada pela confiança! 🌸`,
  },
  {
    id: 'ajuste_recebido',
    label: 'Ajuste recebido',
    description: 'Confirmar recebimento dos ajustes',
    getText: (sale) =>
      `Oi! Recebi suas sugestões de ajuste para o convite de *${sale.event_name}*. Vou fazer as alterações e te mando a nova versão em breve! 🎨`,
  },
  {
    id: 'entrega_link',
    label: 'Enviar link de entrega',
    description: 'Enviar o link final do convite',
    getText: (sale) => {
      const link = sale.delivery_link || '[link do convite]'
      return `Olá! Segue o link do seu convite de *${sale.event_name}*:\n\n👉 ${link}\n\nFoi um prazer trabalhar com vocês! Se precisar de alguma coisa, é só chamar. 🌸`
    },
  },
]

export function getMessageById(id: string): ReadyMessage | undefined {
  return READY_MESSAGES.find((m) => m.id === id)
}
