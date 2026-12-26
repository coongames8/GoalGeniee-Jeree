import { useContext, useEffect, useRef, useState } from "react";
import { Check, CopyAll } from "@mui/icons-material";
import NowPaymentsApi from "@nowpaymentsio/nowpayments-api-js";
import { AuthContext } from "../../AuthContext";
import { PriceContext } from "../../PriceContext";
import { DOLLAR_PLANS, getPlanName, handleUpgrade } from "./paymentUtils";
import PlanSelector from "./PlanSelector";
import Swal from "sweetalert2";

const NP_API_KEY = "D7YT1YV-PCAM4ZN-HX9W5M1-H02KFCV";
const npApi = new NowPaymentsApi({ apiKey: NP_API_KEY });

export default function CryptoPayments({ setUserData }) {
  const { price, setPrice } = useContext(PriceContext);
  const { currentUser } = useContext(AuthContext);
  const [currencies, setCurrencies] = useState(null);
  const [selectedCurrency, setSelectedCurrency] = useState("TUSD");
  const [copied, setCopied] = useState(false);
  const [payment, setPayment] = useState(null);
  const [isGenerating, setIsGenerating] = useState(false);
  const [isPolling, setIsPolling] = useState(false);
  const addressRef = useRef();
  const pollingRef = useRef(null);

  useEffect(() => {
    setPrice(DOLLAR_PLANS[0].value);
    return () => clearInterval(pollingRef.current);
  }, []);

  useEffect(() => {
    fetch("https://api.nowpayments.io/v1/merchant/coins", {
      headers: { "x-api-key": NP_API_KEY },
    })
      .then((res) => res.json())
      .then((data) => setCurrencies(data.selectedCurrencies))
      .catch((err) => console.error("Error fetching currencies:", err));
  }, []);

  const stopPolling = () => {
    clearInterval(pollingRef.current);
    pollingRef.current = null;
    setIsPolling(false);
  };

  const selectCurrency = (currency) => {
    setSelectedCurrency(currency);
    setPayment(null);
  };

  const generateAddress = async () => {
    setIsGenerating(true);
    try {
      const response = await npApi.createPayment({
        price_amount: parseFloat(price),
        price_currency: "usd",
        pay_currency: selectedCurrency.toLowerCase(),
        order_id: `VIP-${getPlanName(price)}-${Date.now()}`,
        order_description: `${getPlanName(price)} VIP Subscription`,
      });
      setPayment(response);
      Swal.fire({
        title: "Address Generated!",
        text: "Please send the exact amount to the address shown.",
        icon: "success",
        timer: 3000,
        showConfirmButton: false,
      });
    } catch (error) {
      Swal.fire({
        title: "Error",
        text: "Failed to generate payment address. Please try again.",
        icon: "error",
        confirmButtonText: "OK",
      });
    } finally {
      setIsGenerating(false);
    }
  };

  const checkStatus = async () => {
    if (!payment) return false;

    try {
      const response = await fetch(
        `https://api.nowpayments.io/v1/payment/${payment.payment_id}`,
        { headers: { "x-api-key": NP_API_KEY } }
      );
      const data = await response.json();
      const status = data.payment_status;

      if (["finished", "confirmed", "sending"].includes(status)) {
        stopPolling();
        Swal.fire({
          title: "Payment Successful! 🎉",
          html: `<div style="text-align: center;">
            <i class="fas fa-check-circle" style="font-size: 48px; color: #10b981;"></i>
            <h3 style="margin: 15px 0;">$${price} Paid</h3>
            <p>Your VIP subscription payment was successful!</p>
          </div>`,
          icon: "success",
          confirmButtonText: "Activate Subscription",
        }).then(() => handleUpgrade(currentUser, price, setUserData));
        return true;
      }

      if (["failed", "refunded", "expired"].includes(status)) {
        stopPolling();
        Swal.fire({
          title: "Payment Failed",
          text: "Your payment was not successful. Please try again.",
          icon: "error",
          confirmButtonText: "Generate New Address",
        }).then(() => setPayment(null));
      }
      return false;
    } catch (error) {
      console.error("Error checking payment status:", error);
      return false;
    }
  };

  const startPolling = () => {
    if (!payment) {
      Swal.fire({
        title: "No Active Payment",
        text: "Please generate a payment address first.",
        icon: "warning",
        confirmButtonText: "OK",
      });
      return;
    }

    setIsPolling(true);
    Swal.fire({
      title: "Monitoring Payment",
      html: `<div style="text-align: center;">
        <i class="fas fa-spinner fa-spin" style="font-size: 48px; color: #667eea;"></i>
        <h3 style="margin: 15px 0;">Waiting for Payment</h3>
        <p>We are monitoring the blockchain for your payment.</p>
        <p style="font-size: 0.85rem; color: #666;">This will automatically update when payment is detected.</p>
      </div>`,
      showConfirmButton: false,
      showCancelButton: true,
      cancelButtonText: "Stop Monitoring",
      didOpen: () => {
        pollingRef.current = setInterval(async () => {
          if (await checkStatus()) Swal.close();
        }, 10000);
        setTimeout(checkStatus, 2000);
      },
      willClose: stopPolling,
    });
  };

  const handleCopy = (e) => {
    e.preventDefault();
    addressRef.current.select();
    document.execCommand("copy");
    setCopied(true);
    setTimeout(() => setCopied(false), 1000);
  };

  const selectPlan = (value) => {
    setPrice(value);
    setPayment(null);
    stopPolling();
  };

  return (
    <div className="crypto-payment-wrapper">
      <PlanSelector plans={DOLLAR_PLANS} onChange={selectPlan} />

      <div className="crypto-details">
        <h3>CRYPTO PAYMENT DETAILS</h3>

        <div className="form-group">
          <label>Select Currency:</label>
          <select
            value={selectedCurrency}
            onChange={(e) => selectCurrency(e.target.value)}
            className="glass-select"
          >
            {currencies?.map((currency) => (
              <option key={currency} value={currency}>
                {currency}
              </option>
            ))}
          </select>
        </div>

        {payment ? (
          <>
            <div className="payment-info">
              <p>
                Amount:{" "}
                <span>
                  {payment.pay_amount} {payment.pay_currency?.toUpperCase()}
                </span>
              </p>
              <p>
                Network: <span>{payment.network?.toUpperCase()}</span>
              </p>
              <p>
                Address: <span>{payment.pay_address}</span>
              </p>
            </div>

            <div className="address-copy">
              <input
                type="text"
                value={payment.pay_address}
                readOnly
                ref={addressRef}
                className="glass-input"
              />
              <button onClick={handleCopy} className="copy-btn">
                {copied ? <Check className="icon" /> : <CopyAll className="icon" />}
              </button>
            </div>

            <div className="crypto-actions">
              <button
                className="generate-address-btn"
                onClick={generateAddress}
                disabled={isGenerating}
              >
                {isGenerating ? "Generating..." : "Generate New Address"}
              </button>

              {!isPolling && (
                <button className="check-status-btn" onClick={startPolling}>
                  Check Payment Status
                </button>
              )}
            </div>

            {isPolling && (
              <div className="polling-indicator">
                <i className="fas fa-spinner fa-spin"></i> Monitoring payment
                status...
              </div>
            )}
          </>
        ) : (
          <button
            className="generate-address-btn full-width"
            onClick={generateAddress}
            disabled={isGenerating}
          >
            {isGenerating ? "Generating Address..." : "Generate Payment Address"}
          </button>
        )}
      </div>
    </div>
  );
}
