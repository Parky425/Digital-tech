import { useState } from 'react'
import { Tag } from 'lucide-react'

interface PromoCodeFormProps {
  promoCode: string | null
  applyPromoCode: (code: string) => { ok: boolean; message: string }
  removePromoCode: () => void
}

export function PromoCodeForm({ promoCode, applyPromoCode, removePromoCode }: PromoCodeFormProps) {
  const [code, setCode] = useState('')
  const [error, setError] = useState('')

  const submit = () => {
    const result = applyPromoCode(code)
    setError(result.ok ? '' : result.message)
    if (result.ok) setCode('')
  }

  return (
    <div className="promo-code-box">
      <div className="promo-form">
        <label htmlFor="promo-code"><Tag size={16} />Промокод</label>
        <div><input id="promo-code" value={code} onChange={(event) => setCode(event.target.value)} onKeyDown={(event) => { if (event.key === 'Enter') { event.preventDefault(); submit() } }} placeholder="Введите код" /><button className="button secondary" type="button" onClick={submit}>Применить</button></div>
        {error && <small className="form-error" role="alert">{error}</small>}
      </div>
      {promoCode && <div className="promo-applied"><span>Применён: <b>{promoCode}</b></span><button type="button" className="remove-promo" onClick={removePromoCode}>Удалить</button></div>}
      {!promoCode && <div className="promo-list" aria-label="Доступные промокоды">
        <span>Попробуйте:</span>
        {['SAVE10', 'TECH5000'].map((promo) => <button type="button" key={promo} onClick={() => setCode(promo)}>{promo}</button>)}
      </div>}
    </div>
  )
}
