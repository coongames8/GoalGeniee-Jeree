import { doc, setDoc } from "firebase/firestore";
import { db, getUser } from "../../firebase";
import Swal from "sweetalert2";

// Plans priced in KES (converted to the user's currency at display time)
export const PLANS = [
  { id: "daily", value: 250, label: "Daily VIP" },
  { id: "weekly", value: 800, label: "7 Days VIP" },
  { id: "monthly", value: 2500, label: "30 Days VIP" },
  { id: "yearly", value: 8500, label: "1 Year VIP" },
];

// Fixed USD plans for crypto payments
export const DOLLAR_PLANS = [
  { id: "daily", value: 2, label: "Daily", price: "$2" },
  { id: "weekly", value: 7, label: "Weekly", price: "$7" },
  { id: "monthly", value: 23, label: "Monthly", price: "$23" },
  { id: "yearly", value: 65, label: "Yearly", price: "$65" },
];

export const getPlanName = (price) => {
  const plan = [...PLANS, ...DOLLAR_PLANS].find((p) => p.value === price);
  return plan ? plan.label.replace(" VIP", "") : "Weekly";
};

export const handleUpgrade = async (currentUser, price, setUserData) => {
  try {
    const userDocRef = doc(db, "users", currentUser.email);
    await setDoc(
      userDocRef,
      {
        email: currentUser.email,
        username: currentUser.email,
        isPremium: true,
        subscription: getPlanName(price),
        subDate: new Date().toISOString(),
      },
      { merge: true }
    );
    await getUser(currentUser.email, setUserData);

    Swal.fire({
      title: "Upgrade Successful! 🎉",
      html: `You have upgraded to ${getPlanName(price)} VIP`,
      icon: "success",
      confirmButtonText: "Continue",
    }).then(() => {
      window.location.pathname = "/";
    });
  } catch (error) {
    Swal.fire({
      title: "Error",
      text: error.message,
      icon: "error",
    });
  }
};

export const formatPhoneNumber = (phone) => {
  const p = phone.toString().replace(/\D/g, "");

  if (p.startsWith("0")) return "254" + p.substring(1);
  if (p.startsWith("7") || p.startsWith("1")) return "254" + p;
  return p;
};

export const isValidPhoneNumber = (phone) => {
  const p = phone.toString().replace(/\D/g, "");

  return (
    (p.length === 10 && (p.startsWith("07") || p.startsWith("01"))) ||
    (p.length === 12 && p.startsWith("254")) ||
    (p.length === 9 && (p.startsWith("7") || p.startsWith("1")))
  );
};
