import { motion } from "motion/react";
import { AlertCircle, CheckCircle, FileSpreadsheet, Link, RefreshCw } from "lucide-react";
import type { useGoogleSheets } from "../hooks/useGoogleSheets";

interface Props {
  sheets: ReturnType<typeof useGoogleSheets>;
  empty: boolean;
  onSync: () => void;
}

export default function SheetsPanel({ sheets, empty, onSync }: Props) {
  return (
                    <motion.div
                      key="sheets-tab"
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -10 }}
                      className="p-5 rounded-3xl wellness-glass border-violet-500/15 flex flex-col gap-5 text-dark-charcoal"
                    >
                      <div className="flex items-center gap-2 text-sage-green pb-1 border-b border-violet-900/10">
                        <FileSpreadsheet className="w-5 h-5 text-emerald-450" />
                        <h3 className="font-serif text-lg font-bold text-dark-charcoal">Google Sheets Cloud Sync</h3>
                      </div>

                      <p className="text-xs text-dark-charcoal/75 leading-relaxed font-sans">
                        Securely backup and mirror your <strong>MindSpace</strong> journaling balances, emotional charts analytics, and period wellness registers directly to a personal Google Sheet dashboard.
                      </p>

                      {/* Keys missing instructions guide */}
                      {sheets.keysMissing ? (
                        <div className="p-4 bg-amber-500/10 border border-amber-900/20 rounded-2xl flex flex-col gap-3 text-xs text-dark-charcoal">
                          <div className="flex gap-2 items-start text-amber-500">
                            <AlertCircle className="w-4.5 h-4.5 shrink-0 mt-0.5 text-amber-500" />
                            <div>
                              <span className="font-bold text-amber-600">Google Sheets API Configuration Required</span>
                              <p className="text-dark-charcoal/80 mt-1 font-normal leading-normal text-[11px]">
                                The workspace currently has no custom Google Client ID defined. Follow these instructions to set up your integration:
                              </p>
                            </div>
                          </div>
                          <ol className="list-decimal pl-5 space-y-1.5 text-dark-charcoal/75 font-sans">
                            <li>Create an OAuth Web Client credential on your <a href="https://console.cloud.google.com/apis/credentials" target="_blank" className="text-cyan-500 underline font-semibold">Google Cloud Console</a>.</li>
                            <li>Set your Authorized Redirect URI to:<br/>
                              <code className="block bg-violet-950/25 p-2 rounded-lg font-mono text-[10px] select-all word-break-all mt-1 lg:max-w-xs xl:max-w-md">
                                {window.location.origin}/auth/callback
                              </code>
                            </li>
                            <li>Add these to the server&apos;s <strong>.env</strong> file, then restart it:
                              <ul className="list-disc pl-4 mt-1 font-semibold space-y-0.5 text-[11px]">
                                <li><code>GOOGLE_CLIENT_ID</code></li>
                                <li><code>GOOGLE_CLIENT_SECRET</code></li>
                              </ul>
                            </li>
                          </ol>
                          <p className="text-[10px] text-dark-charcoal/50 leading-tight italic font-sans">
                            * This setup allows Google credentials validation in local testing contexts. Once saved, restart the server and refresh this page.
                          </p>
                        </div>
                      ) : (
                        <div className="space-y-4">
                          {/* Authentication status panels */}
                           {!sheets.connected ? (
                            <div className="p-5 rounded-2xl bg-violet-950/20 border border-violet-900/15 text-center flex flex-col items-center gap-4">
                              <div className="w-12 h-12 rounded-full bg-violet-900/15 border border-violet-900/10 flex items-center justify-center text-xl shadow-inner">
                                🔒
                              </div>
                              <div>
                                <span className="text-sm font-semibold font-serif block text-dark-charcoal font-bold">Link Google Account</span>
                                <p className="text-[11px] text-dark-charcoal/60 mt-1 max-w-xs font-sans">
                                  Connect to authorize MindSpace to read/write spreadsheets on your behalf.
                                </p>
                              </div>
                              <button
                                onClick={sheets.connect}
                                className="flex items-center gap-2 px-5 py-2.5 bg-slate-100 hover:bg-white text-slate-700 hover:text-slate-900 border border-slate-300 rounded-xl text-xs font-bold transition shadow-sm cursor-pointer hover:scale-[1.02] active:scale-[0.98]"
                              >
                                <svg className="w-4 h-4 mr-1" viewBox="0 0 24 24">
                                  <path fill="#EA4335" d="M12 5.04c1.66 0 3.2.57 4.38 1.69l3.27-3.27C17.67 1.48 15 .8 12 .8 7.35.8 3.4 3.47 1.45 7.42l3.86 3C6.27 7.42 8.92 5.04 12 5.04z" />
                                  <path fill="#4285F4" d="M23.49 12.27c0-.82-.07-1.61-.21-2.38H12v4.51h6.46c-.28 1.46-1.1 2.69-2.34 3.52v2.93h3.78c2.21-2.03 3.49-5.03 3.49-8.58z" />
                                  <path fill="#FBBC05" d="M5.31 14.58a7.17 7.17 0 0 1-.37-2.3c0-.8.13-1.58.37-2.3V6.98H1.45a11.96 11.96 0 0 0 0 10.04l3.86-2.44z" />
                                  <path fill="#34A853" d="M12 23.2c3.24 0 5.97-1.07 7.96-2.93l-3.78-2.93c-1.05.7-2.4 1.12-4.18 1.12-3.08 0-5.73-2.38-6.69-5.38l-3.86 3a11.97 11.97 0 0 0 10.55 7.12z" />
                                </svg>
                                <span>Sign in with Google</span>
                              </button>
                            </div>
                          ) : (
                            <div className="space-y-4">
                              <div className="p-4 rounded-xl bg-emerald-500/10 border border-emerald-900/10 flex items-center justify-between gap-3 text-xs">
                                <div className="flex gap-2 items-center text-emerald-800">
                                  <CheckCircle className="w-4.5 h-4.5 text-emerald-600 shrink-0" />
                                  <div>
                                    <span className="font-bold block text-dark-charcoal">Connected to Google Sheets</span>
                                    <span className="text-[10px] text-dark-charcoal/65 mt-0.5">Cloud Sync is authorized & active</span>
                                  </div>
                                </div>
                                <button
                                  onClick={sheets.disconnect}
                                  className="px-2.5 py-1 text-[10px] font-semibold bg-violet-950/10 hover:bg-red-500/10 hover:text-red-500 text-dark-charcoal border border-violet-900/10 rounded-lg transition shrink-0 cursor-pointer"
                                >
                                  Disconnect
                                </button>
                              </div>

                              {/* Spreadsheet link configuration container */}
                              <div className="p-4 rounded-xl bg-violet-950/25 border border-violet-900/10 space-y-3">
                                <div>
                                  <label className="block text-[10px] font-mono text-sage-green uppercase tracking-wider mb-1 font-bold">
                                    Spreadsheet Link
                                  </label>
                                  <p className="text-[11px] text-dark-charcoal/70 leading-normal">
                                    If you have an existing MindSpace Sheet, paste its ID below. Otherwise, we will automatically create one for you upon synchronizing!
                                  </p>
                                </div>

                                <div className="flex gap-2">
                                  <input
                                    type="text"
                                    value={sheets.spreadsheetId}
                                    onChange={(e) => sheets.setSpreadsheetId(e.target.value)}
                                    placeholder="Automatic Creation (or paste Google Sheet ID)"
                                    className="flex-1 p-2 bg-violet-950/5 border border-violet-900/10 rounded-xl text-xs text-dark-charcoal placeholder-dark-charcoal/30 outline-none focus:border-cyan-500/40"
                                  />
                                </div>

                                {sheets.spreadsheetId && (
                                  <a
                                    href={`https://docs.google.com/spreadsheets/d/${sheets.spreadsheetId}`}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="flex items-center justify-center gap-1.5 w-full py-2 bg-cyan-950/30 hover:bg-cyan-950/40 border border-cyan-800/20 text-cyan-500 rounded-xl text-[11px] font-bold transition hover:scale-[1.01] text-center"
                                  >
                                    <Link className="w-3.5 h-3.5" />
                                    <span>Open Google Sheet Dashboard ↗</span>
                                  </a>
                                )}
                              </div>

                              {/* Sync commands */}
                              <div className="space-y-2 pt-1">
                                <button
                                  onClick={onSync}
                                  disabled={sheets.isSyncing || empty}
                                  className="w-full py-3 bg-emerald-600 hover:bg-emerald-500 text-white rounded-xl text-xs font-bold transition flex items-center justify-center gap-2 cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed hover:scale-[1.01] active:scale-[0.99] shadow-md shadow-cyan-900/10"
                                >
                                  <RefreshCw className={`w-4 h-4 ${sheets.isSyncing ? "animate-spin" : ""}`} />
                                  <span>{sheets.isSyncing ? "Uploading Data..." : "Synchronize Now"}</span>
                                </button>

                                {sheets.lastSynced && (
                                  <div className="text-center text-[10px] text-dark-charcoal/50 font-mono mt-1">
                                    Last Sync Completion: {sheets.lastSynced}
                                  </div>
                                )}

                                {sheets.success && (
                                  <div className="p-2 bg-emerald-500/10 text-emerald-600 border border-emerald-500/20 rounded-xl text-[11px] text-center font-semibold animate-fadeIn">
                                    ✔ Logs mirrored to Google Sheets perfectly!
                                  </div>
                                )}

                                {sheets.error && (
                                  <div className="p-3 bg-red-500/10 text-red-600 border border-red-900/10 rounded-xl text-[11px] text-left leading-relaxed font-sans">
                                    <span className="font-bold block mb-0.5">❌ Sync Failed</span>
                                    {sheets.error}
                                  </div>
                                )}
                              </div>
                            </div>
                          )}
                        </div>
                      )}
                    </motion.div>
  );
}
