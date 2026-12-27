import type { DailyReport, Language, WeeklyReport } from "@/lib/domain";

/**
 * WhatsApp report template generator (daily + weekly, Hindi + English).
 *
 * Production sends these via WhatsApp Business API — note Meta requires
 * pre-approved template messages for business-initiated conversations
 * outside the 24h window, so keep the {{placeholders}} stable when
 * submitting templates for approval. TODO: WHATSAPP_PHONE_NUMBER_ID +
 * WHATSAPP_ACCESS_TOKEN via secure entry, then POST to Graph API.
 */

export type ReportLanguage = Extract<Language, "hi" | "en" | "hi-en">;

function lang(language: Language): ReportLanguage {
  return language === "en" ? "en" : language === "hi-en" ? "hi-en" : "hi";
}

export function dailyWhatsAppReport(report: DailyReport, language: Language = "hi"): string {
  const l = lang(language);
  const lines: string[] = [];
  if (l === "en") {
    lines.push(`🌅 *Kinara Care — Daily update* (${report.dateLabel})`);
    lines.push(`✅ Spoke with ${report.parentName} at ${report.callTimeLabel}.`);
    if (report.quote) lines.push(`💬 "${report.quote}"`);
    lines.push(`😊 Mood: ${report.mood}`);
    lines.push(`🍽️ Food: ${report.food}`);
    lines.push(`😴 Sleep: ${report.sleep}`);
    lines.push(`💊 Medicines: ${report.medicinesTaken}`);
    if (report.discomfort) lines.push(`🦵 Discomfort: ${report.discomfort}`);
    lines.push(`📞 Next call: ${report.nextCallLabel}`);
    lines.push(`_Kinara is a check-in companion, not a doctor. Reply STOP to pause alerts._`);
  } else if (l === "hi-en") {
    lines.push(`🌅 *Kinara Care — Aaj ki report* (${report.dateLabel})`);
    lines.push(`✅ ${report.parentName} se ${report.callTimeLabel} baat ho gayi.`);
    if (report.quote) lines.push(`💬 "${report.quote}"`);
    lines.push(`😊 Mood: ${report.mood}`);
    lines.push(`🍽️ Khana: ${report.food}`);
    lines.push(`😴 Neend: ${report.sleep}`);
    lines.push(`💊 Dawai: ${report.medicinesTaken}`);
    if (report.discomfort) lines.push(`🦵 Takleef: ${report.discomfort}`);
    lines.push(`📞 Agli call: ${report.nextCallLabel}`);
    lines.push(`_Kinara check-in saathi hai, doctor nahi. Alert band karne ke liye STOP likhein._`);
  } else {
    lines.push(`🌅 *किनारा केयर — आज की रिपोर्ट* (${report.dateLabel})`);
    lines.push(`✅ ${report.parentName} से ${report.callTimeLabel} बात हो गई।`);
    if (report.quote) lines.push(`💬 "${report.quote}"`);
    lines.push(`😊 मन: ${report.mood}`);
    lines.push(`🍽️ खाना: ${report.food}`);
    lines.push(`😴 नींद: ${report.sleep}`);
    lines.push(`💊 दवाई: ${report.medicinesTaken}`);
    if (report.discomfort) lines.push(`🦵 तकलीफ़: ${report.discomfort}`);
    lines.push(`📞 अगली कॉल: ${report.nextCallLabel}`);
    lines.push(`_किनारा साथ देने वाली सेवा है, डॉक्टर नहीं। अलर्ट बंद करने के लिए STOP लिखें।_`);
  }
  return lines.join("\n");
}

export function weeklyWhatsAppReport(report: WeeklyReport, language: Language = "hi"): string {
  const l = lang(language);
  const lines: string[] = [];
  if (l === "en") {
    lines.push(`🌅 *Kinara Care — Weekly report* (${report.weekLabel})`);
    lines.push(`👵 ${report.parentName}`);
    lines.push(`📞 Calls completed: ${report.callsCompleted}/${report.callsScheduled}`);
    lines.push(`💊 Medicine adherence: ${report.medicineAdherencePct}%`);
    lines.push(`😊 Mood this week: ${report.moodSummary}`);
    if (report.highlights.length) {
      lines.push(`✨ Highlights:`);
      report.highlights.forEach((h) => lines.push(`• ${h}`));
    }
    if (report.concerns.length) {
      lines.push(`⚠️ To watch:`);
      report.concerns.forEach((c) => lines.push(`• ${c}`));
    } else {
      lines.push(`✅ No concerns this week.`);
    }
  } else if (l === "hi-en") {
    lines.push(`🌅 *Kinara Care — Hafte ki report* (${report.weekLabel})`);
    lines.push(`👵 ${report.parentName}`);
    lines.push(`📞 Calls ho gayi: ${report.callsCompleted}/${report.callsScheduled}`);
    lines.push(`💊 Dawai adherence: ${report.medicineAdherencePct}%`);
    lines.push(`😊 Is hafte mood: ${report.moodSummary}`);
    if (report.highlights.length) {
      lines.push(`✨ Achhi baatein:`);
      report.highlights.forEach((h) => lines.push(`• ${h}`));
    }
    if (report.concerns.length) {
      lines.push(`⚠️ Dhyaan dein:`);
      report.concerns.forEach((c) => lines.push(`• ${c}`));
    } else {
      lines.push(`✅ Is hafte koi chinta ki baat nahi.`);
    }
  } else {
    lines.push(`🌅 *किनारा केयर — हफ़्ते की रिपोर्ट* (${report.weekLabel})`);
    lines.push(`👵 ${report.parentName}`);
    lines.push(`📞 कॉल हुईं: ${report.callsCompleted}/${report.callsScheduled}`);
    lines.push(`💊 दवाई नियमितता: ${report.medicineAdherencePct}%`);
    lines.push(`😊 इस हफ़्ते मन: ${report.moodSummary}`);
    if (report.highlights.length) {
      lines.push(`✨ अच्छी बातें:`);
      report.highlights.forEach((h) => lines.push(`• ${h}`));
    }
    if (report.concerns.length) {
      lines.push(`⚠️ ध्यान दें:`);
      report.concerns.forEach((c) => lines.push(`• ${c}`));
    } else {
      lines.push(`✅ इस हफ़्ते कोई चिंता की बात नहीं।`);
    }
  }
  return lines.join("\n");
}

/** Missed-call alert (after the retry ladder is exhausted). */
export function missedCallAlert(parentName: string, language: Language = "hi"): string {
  const l = lang(language);
  if (l === "en") {
    return `⚠️ *Kinara Care:* We could not reach ${parentName} after 3 attempts today. Please try calling, or ask your local contact to check in. We will keep trying.`;
  }
  if (l === "hi-en") {
    return `⚠️ *Kinara Care:* Aaj 3 koshishon ke baad bhi ${parentName} se baat nahi ho payi. Kripya aap call karke dekhein, ya local contact ko check karne ko kahein. Hum koshish jaari rakhenge.`;
  }
  return `⚠️ *किनारा केयर:* आज 3 कोशिशों के बाद भी ${parentName} से बात नहीं हो पाई। कृपया आप कॉल करके देखें, या स्थानीय संपर्क को देखने को कहें। हम कोशिश जारी रखेंगे।`;
}

/** Emergency alert — first step of the escalation ladder. */
export function emergencyAlert(parentName: string, detail: string, language: Language = "hi"): string {
  const l = lang(language);
  if (l === "en") {
    return `🚨 *Kinara Care URGENT:* ${parentName} may need help — "${detail}". Our team is calling back now and alerting your local contact. Please call ${parentName} right away. Kinara is not an ambulance service; if this is a medical emergency, call local emergency services.`;
  }
  if (l === "hi-en") {
    return `🚨 *Kinara Care URGENT:* ${parentName} ko madad chahiye ho sakti hai — "${detail}". Hamari team abhi call-back kar rahi hai aur local contact ko alert kar rahi hai. Kripya turant ${parentName} ko call karein. Kinara ambulance service nahi hai; medical emergency ho to local emergency number par call karein.`;
  }
  return `🚨 *किनारा केयर URGENT:* ${parentName} को मदद चाहिए हो सकती है — "${detail}"। हमारी टीम अभी कॉल-बैक कर रही है और स्थानीय संपर्क को अलर्ट कर रही है। कृपया तुरंत ${parentName} को कॉल करें। किनारा एम्बुलेंस सेवा नहीं है; मेडिकल इमरजेंसी हो तो स्थानीय इमरजेंसी नंबर पर कॉल करें।`;
}

/** Medicine reminder for the parent (optional WhatsApp, big simple text). */
export function medicineReminder(medicine: string, language: Language = "hi"): string {
  const l = lang(language);
  if (l === "en") return `🙏 Namaste! Time for your medicine: *${medicine}*. Reply *Taken* after taking it.`;
  if (l === "hi-en") return `🙏 Namaste! Dawai ka time ho gaya: *${medicine}*. Lene ke baad *Li* likh kar bhejein.`;
  return `🙏 नमस्ते! दवाई का समय हो गया: *${medicine}*। लेने के बाद *ली* लिखकर भेजें।`;
}
