import { Link } from 'react-router-dom'
import { Check, Coins, Gift, Sparkles } from 'lucide-react'
import { siteDecorations } from '../data/siteDecorations'
import { useStore } from '../context/useStore'

export default function DecorPage() {
  const { bonusProgram, purchaseDecoration, toggleDecoration } = useStore()

  return (
    <div className="container decor-page">
      <div className="page-heading">
        <div><span>Персонализация магазина</span><h1>Декор для сайта</h1></div>
        <Link className="button secondary" to="/wallet"><Coins size={17} />Баллы: {bonusProgram.points.toLocaleString('ru-RU')}</Link>
      </div>
      <p className="decor-intro">Получайте 12% от суммы заказа бонусными баллами и тратьте их на оформление DIGITALTECH. Купленный декор можно включать и выключать без повторной оплаты.</p>
      <div className="decor-grid">
        {siteDecorations.map((decoration) => {
          const purchased = bonusProgram.purchasedDecor.includes(decoration.id)
          const enabled = bonusProgram.enabledDecor.includes(decoration.id)
          const canAfford = bonusProgram.points >= decoration.price
          return (
            <article className={`decor-card${purchased ? ' purchased' : ''}`} key={decoration.id}>
              <div className="decor-card-icon" aria-hidden="true">{decoration.icon}</div>
              <div className="decor-card-copy">
                <h2>{decoration.name}</h2>
                <p>{decoration.description}</p>
              </div>
              <div className="decor-card-footer">
                <span><Coins size={15} />{decoration.price.toLocaleString('ru-RU')} баллов</span>
                {purchased ? (
                  <button
                    className={`button ${enabled ? 'primary' : 'secondary'} decor-toggle`}
                    type="button"
                    aria-pressed={enabled}
                    onClick={() => toggleDecoration(decoration.id)}
                  >
                    {enabled ? <Check size={16} /> : <Sparkles size={16} />}
                    {enabled ? 'Включено' : 'Выключено'}
                  </button>
                ) : (
                  <button
                    className="button primary decor-buy"
                    type="button"
                    disabled={!canAfford}
                    title={canAfford ? undefined : `Не хватает ${decoration.price - bonusProgram.points} баллов`}
                    onClick={() => purchaseDecoration(decoration.id)}
                  >
                    <Gift size={16} />Купить за {decoration.price}
                  </button>
                )}
              </div>
              {!purchased && !canAfford && <small className="decor-shortfall">Не хватает {decoration.price - bonusProgram.points} баллов</small>}
            </article>
          )
        })}
      </div>
    </div>
  )
}
