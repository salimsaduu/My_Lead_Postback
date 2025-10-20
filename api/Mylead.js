import admin from "firebase-admin";

const serviceAccount = JSON.parse(process.env.FIREBASE_SERVICE_ACCOUNT);

if (!admin.apps.length) {
  admin.initializeApp({
    credential: admin.credential.cert(serviceAccount),
  });
}

const db = admin.firestore();

// 1 USD = 5000 coins
const USD_TO_COINS = 5000;

export default async function handler(req, res) {
  try {
    const { subid, payout } = req.query;

    if (!subid || !payout) {
      return res.status(400).json({ error: "Missing subid or payout" });
    }

    const uid = subid; // sent from iframe ?subid=UID
    const usd = parseFloat(payout);
    const coins = Math.round(usd * USD_TO_COINS);

    const userRef = db.collection("users").doc(uid);
    const userSnap = await userRef.get();

    if (!userSnap.exists) {
      return res.status(404).json({ error: "User not found" });
    }

    const currentBalance = userSnap.data().balance || 0;
    const newBalance = currentBalance + coins;

    await userRef.update({
      balance: newBalance,
      lastOffer: {
        source: "MyLead",
        payout_usd: usd,
        reward_coins: coins,
        time: new Date().toISOString(),
      },
    });

    return res.status(200).json({
      success: true,
      uid,
      payout_usd: usd,
      coins_added: coins,
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Server error" });
  }
}
