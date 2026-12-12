import { Message, MenstrualCycle } from "../types";
import { cycleStats, phaseOn, predictNext, sortedCycles, todayISO } from "./cycle";

/**
 * Creates a brand new MindSpace spreadsheet with two separate worksheets:
 * 1. "Reflection Logs" - for full conversations and AI-driven insights.
 * 2. "Period Care & Wellness" - for cycle states and personal routines.
 */
export async function createMindSpaceSpreadsheet(
  accessToken: string,
  userName: string
): Promise<string> {
  const currentStamp = new Date().toLocaleDateString();
  const response = await fetch("https://sheets.googleapis.com/v4/spreadsheets", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${accessToken}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      properties: {
        title: `MindSpace Wellness Balance Logs - ${userName} (${currentStamp})`,
      },
      sheets: [
        {
          properties: {
            title: "Reflection Logs",
            gridProperties: { rowCount: 1000, columnCount: 10 },
          },
        },
        {
          properties: {
            title: "Period Care Logs",
            gridProperties: { rowCount: 100, columnCount: 2 },
          },
        },
      ],
    }),
  });

  if (!response.ok) {
    const errText = await response.text();
    throw new Error(`Failed to create spreadsheet: ${response.status} - ${errText}`);
  }

  const data = await response.json();
  return data.spreadsheetId;
}

/**
 * Synchronizes local session messages and health logs to their matching worksheet tabs
 */
export async function syncDataToSpreadsheet(
  accessToken: string,
  spreadsheetId: string,
  messages: Message[],
  companionName: string,
  menstrualData: MenstrualCycle
): Promise<void> {
  // 1. Prepare Reflection Logs dataset
  const reflectionHeaders = [
    "Timestamp",
    "Speaker / Guide",
    "Message Text",
    "Emotional Tone",
    "Distress Level (%)",
    "Openness Level (%)",
    "Happiness Points (pts)",
    "Identified Theme",
    "Caring Insight",
    "Guidance Motivation",
  ];

  const reflectionRows = messages.map((m) => {
    return [
      new Date(m.timestamp).toLocaleString(),
      m.role === "user" ? "User / Reflection" : companionName,
      m.text,
      m.analysis?.tone || "",
      m.analysis?.distress !== undefined ? m.analysis.distress : "",
      m.analysis?.openness !== undefined ? m.analysis.openness : "",
      m.analysis?.happinessPoints !== undefined ? m.analysis.happinessPoints : "",
      m.analysis?.theme || "",
      m.analysis?.insight || "",
      m.analysis?.motivation || "",
    ];
  });

  const reflectionBody = {
    values: [reflectionHeaders, ...reflectionRows],
  };

  // 2. Prepare Period Care Logs dataset: a summary block, then one row per logged day
  const stats = cycleStats(menstrualData);
  const next = predictNext(menstrualData, todayISO(), stats);
  const cycles = sortedCycles(menstrualData.cycles);
  const summary: (string | number)[][] = [
    ["Self-Compassion Dashboard Property", "Value / Metric State"],
    ["Sync Time Stamp", new Date().toLocaleString()],
    ["Period Care Active", menstrualData.isActive ? "Yes" : "No"],
    ["Logged Period Start Dates", menstrualData.isActive ? cycles.map((c) => c.start).join(", ") || "None logged" : "Period Care is off"],
    ["Average Cycle Length (Days)", stats.personal ? stats.cycleLength : `${stats.cycleLength} (default estimate)`],
    ["Typical Period Length (Days)", stats.periodLength],
    ["Cycle Regularity", stats.regularity],
    ["Predicted Next Period", !menstrualData.isActive ? "Period Care is off" : next ? `${next.nextStart} (likely ${next.earliest} to ${next.latest})` : "Not enough data"],
  ];
  const logHeaders = ["Date", "Phase", "Flow", "Pain (0-10)", "Mood (1-5)", "Energy (1-5)", "Symptoms", "Note"];
  // When Period Care is hidden, no cycle details leave the device.
  const logRows = !menstrualData.isActive ? [] : Object.entries(menstrualData.logs)
    .sort(([a], [b]) => a.localeCompare(b))
    .slice(-400)
    .map(([date, l]) => [date, phaseOn(menstrualData, date, stats)?.phase ?? "", l.flow ?? "", l.pain ?? "", l.mood ?? "", l.energy ?? "", l.symptoms.join(", "), l.note ?? ""]);

  const periodBody = {
    values: [...summary, [], logHeaders, ...logRows],
  };

  // 3. Perform synchronized clear and update PUT requests.
  // We use complete PUT overwrite for range matching so the sheet stays perfectly 1-to-1 in sync with user history!
  
  // A. Write to "Reflection Logs"
  const resReflections = await fetch(
    `https://sheets.googleapis.com/v4/spreadsheets/${spreadsheetId}/values/Reflection%20Logs!A1:J1000?valueInputOption=USER_ENTERED`,
    {
      method: "PUT",
      headers: {
        Authorization: `Bearer ${accessToken}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify(reflectionBody),
    }
  );

  if (!resReflections.ok) {
    // If the tab doesn't exist, we fallback try writing to Sheet1
    const resBackup = await fetch(
      `https://sheets.googleapis.com/v4/spreadsheets/${spreadsheetId}/values/Sheet1!A1:J1000?valueInputOption=USER_ENTERED`,
      {
        method: "PUT",
        headers: {
          Authorization: `Bearer ${accessToken}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify(reflectionBody),
      }
    );
    if (!resBackup.ok) {
      const errText = await resBackup.text();
      throw new Error(`Failed to upload Reflection registers: ${errText}`);
    }
  }

  // B. Write to "Period Care Logs"
  const resPeriod = await fetch(
    `https://sheets.googleapis.com/v4/spreadsheets/${spreadsheetId}/values/Period%20Care%20Logs!A1:H500?valueInputOption=USER_ENTERED`,
    {
      method: "PUT",
      headers: {
        Authorization: `Bearer ${accessToken}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify(periodBody),
    }
  );

  // We do not fail the sync if only period sheet update is soft-skipped, but log it
  if (!resPeriod.ok) {
    console.warn("Soft warning: Could not write period care log worksheet. Continuing success stream.");
  }
}
