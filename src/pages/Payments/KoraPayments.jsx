import { useContext, useEffect, useState } from "react";
import { AuthContext } from "../../AuthContext";
import { PriceContext } from "../../PriceContext";
import { useCurrency } from "../../CurrencyContext";
import { PLANS, getPlanName, handleUpgrade } from "./paymentUtils";
import PlanSelector from "./PlanSelector";
import Swal from "sweetalert2";

export default function KoraPayments({ setUserData }) {
  const { price, setPrice } = useContext(PriceContext);
  const { currentUser } = useContext(AuthContext);
  const {
    selectedCountry,
    setSelectedCountry,
    showCountrySelector,
    setShowCountrySelector,
    getCountries,
    getSymbol,
    getCurrencyCode,
    convertPrice,
  } = useCurrency();
  const [processing, setProcessing] = useState(false);

  const countries = getCountries();

  const getAmount = () => convertPrice(price);

  useEffect(() => {
    const reference = new URLSearchParams(window.location.search).get("reference");
    if (reference && !processing) verifyTransaction();
  }, []);

  const verifyTransaction = async () => {
    setProcessing(true);
    Swal.fire({
      title: "Verifying Payment",
      text: "Please wait...",
      allowOutsideClick: false,
      showConfirmButton: false,
      didOpen: () => Swal.showLoading(),
    });

    try {
      Swal.close();
      await handleUpgrade(currentUser, price, setUserData);
      window.history.replaceState({}, document.title, window.location.pathname);
    } catch (error) {
      Swal.fire({
        title: "Verification Error",
        text: "Please contact support",
        icon: "error",
        confirmButtonText: "OK",
      });
    } finally {
      setProcessing(false);
    }
  };

  const handlePayment = async () => {
    if (!currentUser) {
      Swal.fire({
        title: "Login Required",
        text: "Please login first",
        icon: "warning",
        confirmButtonText: "OK",
      });
      return;
    }

    setProcessing(true);
    Swal.fire({
      title: "Initializing Payment",
      text: "Please wait...",
      allowOutsideClick: false,
      showConfirmButton: false,
      didOpen: () => Swal.showLoading(),
    });

    try {
      const countryConfig = countries[selectedCountry];
      const reference = `ref-${Date.now()}-${Math.random().toString(36).slice(2, 11)}`;
      const currentUrl = window.location.href.split("?")[0];

      const response = await fetch(
        "https://api.korapay.com/merchant/api/v1/charges/initialize",
        {
          method: "POST",
          headers: {
            Authorization: `Bearer sk_live_QSCFYWDHaEL8Yv3V4JA49G7vm2muVRHxAiBhuhgP`,
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            amount: getAmount(),
            redirect_url: `${currentUrl}?reference=`,
            currency: countryConfig.currency,
            reference,
            narration: `${getPlanName(price)} VIP Subscription`,
            customer: {
              name: currentUser.email?.split("@")[0] || "Customer",
              email: currentUser.email,
            },
            metadata: { plan: getPlanName(price), user_id: currentUser.email },
          }),
        }
      );

      const result = await response.json();
      Swal.close();

      if (result.status && result.data?.checkout_url) {
        window.location.href = result.data.checkout_url;
      } else {
        throw new Error(result.message || "Failed to initialize payment");
      }
    } catch (error) {
      setProcessing(false);
      Swal.fire({
        title: "Payment Error",
        text: error.message,
        icon: "error",
        confirmButtonText: "OK",
      });
    }
  };

  return (
    <div className="kora-payment-wrapper">
      <div className="country-selector">
        <div
          className="selected-country"
          onClick={() => setShowCountrySelector(!showCountrySelector)}
        >
          <span className="flag">{countries[selectedCountry]?.flag || "🌍"}</span>
          <span className="country-name">{selectedCountry}</span>
          <span className="dropdown-arrow">
            {showCountrySelector ? "▲" : "▼"}
          </span>
        </div>

        {showCountrySelector && (
          <div className="country-dropdown">
            {Object.entries(countries).map(([country, config]) => (
              <div
                key={country}
                className={`country-option ${selectedCountry === country ? "active" : ""}`}
                onClick={() => {
                  setSelectedCountry(country);
                  setShowCountrySelector(false);
                }}
              >
                <span className="flag">{config.flag}</span>
                <span className="country-name">{country}</span>
                <span className="currency">{config.currency}</span>
              </div>
            ))}
          </div>
        )}
      </div>

      <PlanSelector plans={PLANS} />

      <div className="kora-payment">
        <h3>
          GET {getPlanName(price).toUpperCase()} VIP FOR {getSymbol()}{" "}
          {getAmount().toLocaleString()}
        </h3>

        <button
          onClick={handlePayment}
          className="confirm-payment-btn"
          disabled={processing}
        >
          {processing ? "PROCESSING..." : "Pay Now"}
        </button>
      </div>
    </div>
  );
}
