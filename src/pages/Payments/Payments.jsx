import { useCallback, useState } from "react";
import { useCurrency } from "../../CurrencyContext";
import AppHelmet from "../../components/AppHelmet";
import CryptoPayments from "./CryptoPayments";
import KoraPayments from "./KoraPayments";
import PaystackPayments from "./PaystackPayments";

export default function Payments({ setUserData }) {
  const [paymentType, setPaymentType] = useState("mpesa");
  const { getCurrencyCode } = useCurrency();

  const handlePaymentChange = useCallback((e) => {
    setPaymentType(e.target.value);
  }, []);

  const renderPaymentType = () => {
    if (paymentType === "crypto") {
      return <CryptoPayments setUserData={setUserData} />;
    }
    return getCurrencyCode() === "KES" ? (
      <PaystackPayments setUserData={setUserData} />
    ) : (
      <KoraPayments setUserData={setUserData} />
    );
  };

  return (
    <div className="payments">
      <AppHelmet title="Pay" location="/pay" />
      <div className="wrapper">
        <h2>Select Payment Method</h2>
        <form className="method">
          <fieldset>
            <input
              name="payment-method"
              type="radio"
              value="mpesa"
              id="mpesa"
              checked={paymentType === "mpesa"}
              onChange={handlePaymentChange}
            />
            <label htmlFor="mpesa">Mobile Payments 📲</label>
          </fieldset>
          <fieldset>
            <input
              name="payment-method"
              type="radio"
              value="crypto"
              id="crypto"
              checked={paymentType === "crypto"}
              onChange={handlePaymentChange}
            />
            <label htmlFor="crypto">Crypto ₿</label>
          </fieldset>
        </form>
      </div>
      {renderPaymentType()}
    </div>
  );
}
