import { useContext } from "react";
import { PriceContext } from "../../PriceContext";
import { useCurrency } from "../../CurrencyContext";

export default function PlanSelector({ plans, onChange }) {
  const { price, setPrice } = useContext(PriceContext);
  const { getSymbol, convertPrice } = useCurrency();

  const selectPlan = (value) => {
    setPrice(value);
    onChange?.(value);
  };

  return (
    <div className="plan-selector">
      {plans.map((plan) => (
        <label
          key={plan.id}
          className={`plan-option ${price === plan.value ? "active" : ""}`}
        >
          <input
            type="radio"
            name="subscription-plan"
            value={plan.value}
            checked={price === plan.value}
            onChange={() => selectPlan(plan.value)}
          />
          <span className="plan-label">{plan.label}</span>
          <span className="plan-price">
            {plan.price ?? `${getSymbol()} ${convertPrice(plan.value).toLocaleString()}`}
          </span>
        </label>
      ))}
    </div>
  );
}
