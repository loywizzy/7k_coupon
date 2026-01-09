"use client";

import { useState, useRef, useEffect } from "react";
import { COUPONS, LAST_UPDATE } from "@/lib/coupons";
import { Terminal, ShieldCheck, AlertCircle, Play, Loader2, List } from "lucide-react";

type LogType = {
    id: number;
    time: string;
    code: string;
    status: "success" | "error" | "warning" | "info";
    message: string;
};

export default function Home() {
    const [pid, setPid] = useState("");
    const [isRedeeming, setIsRedeeming] = useState(false);
    const [logs, setLogs] = useState<LogType[]>([]);
    const [stats, setStats] = useState({ success: 0, failed: 0, total: COUPONS.length });
    const logEndRef = useRef<HTMLDivElement>(null);

    // Auto-scroll logs
    useEffect(() => {
        logEndRef.current?.scrollIntoView({ behavior: "smooth" });
    }, [logs]);

    const addLog = (code: string, status: LogType["status"], message: string) => {
        setLogs((prev) => [
            ...prev,
            {
                id: Date.now(),
                time: new Date().toLocaleTimeString('th-TH'),
                code,
                status,
                message,
            },
        ]);
    };

    const handleRedeem = async () => {
        if (!pid.trim()) {
            alert("กรุณากรอก UID ของคุณก่อน");
            return;
        }

        setIsRedeeming(true);
        setLogs([]);
        setStats({ success: 0, failed: 0, total: COUPONS.length });
        addLog("ระบบ", "info", `เริ่มต้นกระบวนการแลกคูปอง | UID: ${pid.substring(0, 8)}...`);

        for (const code of COUPONS) {
            addLog(code, "info", "กำลังแลก...");

            try {
                const res = await fetch("/api/redeem", {
                    method: "POST",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({ pid, couponCode: code }),
                });

                const result = await res.json();

                if (result.success) {
                    addLog(code, "success", "✅ แลกสำเร็จ! (รางวัลถูกส่งไปที่กล่องจดหมายในเกม)");
                    setStats(prev => ({ ...prev, success: prev.success + 1 }));
                } else {
                    // Parse error message with Thai explanations
                    const rawMsg = result.data?.errorMessage || result.data?.errorCause || result.message || "Unknown Error";
                    let friendlyMsg = rawMsg;
                    let status: LogType['status'] = 'error';

                    // Check Korean error messages first
                    if (String(rawMsg).includes('회원번호 확인 후')) {
                        friendlyMsg = "❌ UID ไม่ถูกต้อง (กรุณาตรวจสอบ UID ของคุณให้ถูกต้อง)";
                        status = 'error';
                    } else if (String(rawMsg).includes('해당 쿠폰의 교환 횟수를 초과하였습니다')) {
                        friendlyMsg = "⚠️ เกินจำนวนครั้งที่แลกได้ (คูปองนี้ถูกแลกครบจำนวนครั้งที่กำหนดแล้ว)";
                        status = 'warning';
                    } else if (String(rawMsg).includes('이미 쿠폰을 사용하였거나') || String(rawMsg).includes('유효기간이 지난')) {
                        friendlyMsg = "⚠️ ใช้แล้วหรือหมดอายุ (คูปองนี้เคยถูกใช้ไปแล้ว หรือหมดอายุการใช้งาน)";
                        status = 'warning';
                    } else if (String(rawMsg).includes('used') || String(rawMsg).includes('already')) {
                        friendlyMsg = "⚠️ ใช้แล้ว (คูปองนี้เคยถูกใช้ไปแล้วในบัญชีนี้)";
                        status = 'warning';
                    } else if (String(rawMsg).includes('Expired')) {
                        friendlyMsg = "⏰ หมดอายุ (คูปองนี้หมดอายุการใช้งานแล้ว)";
                        status = 'warning';
                    } else if (String(rawMsg).includes('Invalid') || String(rawMsg).includes('잘못된')) {
                        friendlyMsg = "❌ รหัสไม่ถูกต้อง (ไม่มีคูปองนี้ในระบบ หรืออาจหมดอายุ)";
                    } else {
                        friendlyMsg = `⚠️ ผิดพลาด: ${rawMsg}`;
                    }

                    addLog(code, status, friendlyMsg);
                    setStats(prev => ({ ...prev, failed: prev.failed + 1 }));
                }

            } catch (error) {
                addLog(code, "error", "❌ เกิดข้อผิดพลาดเครือข่าย (ไม่สามารถเชื่อมต่อเซิร์ฟเวอร์)");
                setStats(prev => ({ ...prev, failed: prev.failed + 1 }));
            }

            // Delay to prevent rate limiting
            await new Promise((r) => setTimeout(r, 1000));
        }

        addLog("ระบบ", "info", `🎉 เสร็จสิ้น! แลกสำเร็จ ${stats.success} จาก ${COUPONS.length} โค้ด`);
        setIsRedeeming(false);
    };

    return (
        <main className="min-h-screen p-4 md:p-8 flex flex-col items-center justify-center relative overflow-hidden">
            {/* Background Elements */}
            <div className="absolute top-0 left-0 w-full h-full overflow-hidden -z-10 pointer-events-none">
                <div className="absolute top-[-10%] left-[-10%] w-[40%] h-[40%] bg-purple-900/20 rounded-full blur-[100px]" />
                <div className="absolute bottom-[-10%] right-[-10%] w-[40%] h-[40%] bg-blue-900/20 rounded-full blur-[100px]" />
            </div>

            <div className="w-full max-w-7xl grid grid-cols-1 lg:grid-cols-3 gap-6 z-10">

                {/* Left Column: Input & Stats */}
                <div className="flex flex-col gap-6">
                    <div className="space-y-2">
                        <h1 className="text-4xl md:text-5xl font-bold bg-clip-text text-transparent bg-gradient-to-r from-yellow-400 to-orange-500 drop-shadow-sm">
                            7K Re:BIRTH
                        </h1>
                        <h2 className="text-xl md:text-2xl font-light text-gray-300">
                            ระบบแลกคูปองอัตโนมัติ
                        </h2>
                        <p className="text-sm text-gray-500 max-w-md">
                            แลกคูปองได้ง่ายๆ เพียงใส่ UID แล้วระบบจะแลกทุกโค้ดให้อัตโนมัติ
                        </p>
                    </div>

                    <div className="bg-white/5 border border-white/10 p-6 rounded-2xl backdrop-blur-sm shadow-xl">
                        <div className="space-y-4">
                            <div>
                                <label className="text-xs uppercase tracking-wider text-gray-400 mb-2 block font-semibold">
                                    UID
                                </label>
                                <input
                                    type="text"
                                    value={pid}
                                    onChange={(e) => setPid(e.target.value)}
                                    placeholder="เช่น 123456789..."
                                    className="w-full bg-black/40 border border-white/10 rounded-lg px-4 py-3 text-white placeholder-gray-600 focus:outline-none focus:ring-2 focus:ring-yellow-500/50 transition-all font-mono"
                                />
                            </div>

                            <button
                                onClick={handleRedeem}
                                disabled={isRedeeming}
                                className={`w-full py-4 rounded-xl font-bold text-lg flex items-center justify-center gap-2 transition-all transform active:scale-95 ${isRedeeming
                                    ? "bg-gray-800 text-gray-400 cursor-not-allowed"
                                    : "bg-gradient-to-r from-yellow-500 to-orange-600 hover:from-yellow-400 hover:to-orange-500 text-black shadow-lg shadow-orange-500/20"
                                    }`}
                            >
                                {isRedeeming ? (
                                    <><Loader2 className="animate-spin" /> กำลังแลก...</>
                                ) : (
                                    <><Play fill="currentColor" /> เริ่มแลกคูปอง</>
                                )}
                            </button>
                        </div>
                    </div>

                    {/* Stats Grid */}
                    <div className="grid grid-cols-3 gap-4">
                        <div className="bg-gray-900/50 border border-white/5 p-4 rounded-xl text-center">
                            <div className="text-2xl font-bold text-white">{stats.total}</div>
                            <div className="text-xs text-gray-500 uppercase">ทั้งหมด</div>
                        </div>
                        <div className="bg-green-900/20 border border-green-500/20 p-4 rounded-xl text-center">
                            <div className="text-2xl font-bold text-green-400">{stats.success}</div>
                            <div className="text-xs text-green-500 uppercase">สำเร็จ</div>
                        </div>
                        <div className="bg-red-900/20 border border-red-500/20 p-4 rounded-xl text-center">
                            <div className="text-2xl font-bold text-red-400">{stats.failed}</div>
                            <div className="text-xs text-red-500 uppercase">ล้มเหลว</div>
                        </div>
                    </div>
                </div>

                {/* Middle Column: Terminal Log */}
                <div className="bg-[#0c0c0c] border border-white/10 rounded-2xl overflow-hidden shadow-2xl flex flex-col h-[600px]">
                    <div className="bg-[#1a1a1a] border-b border-white/5 px-4 py-3 flex items-center gap-2">
                        <Terminal size={16} className="text-gray-400" />
                        <span className="text-xs font-mono text-gray-400">ล็อกระบบ</span>
                    </div>
                    <div className="flex-1 p-4 overflow-y-auto font-mono text-sm space-y-2 scrollbar-thin scrollbar-thumb-gray-800 scrollbar-track-transparent">
                        {logs.length === 0 && (
                            <div className="h-full flex flex-col items-center justify-center text-gray-600 gap-2">
                                <ShieldCheck size={32} />
                                <span>พร้อมเริ่มต้น...</span>
                            </div>
                        )}
                        {logs.map((log) => (
                            <div key={log.id} className="flex gap-3 animate-in fade-in slide-in-from-left-2 duration-300">
                                <span className="text-gray-600 text-xs mt-0.5">{log.time}</span>
                                <div className="flex-1">
                                    <span className="text-gray-400 font-bold mr-2">[{log.code}]</span>
                                    <span className={`${log.status === 'success' ? 'text-green-400' :
                                        log.status === 'error' ? 'text-red-400' :
                                            log.status === 'warning' ? 'text-yellow-400' :
                                                'text-blue-400'
                                        }`}>
                                        {log.message}
                                    </span>
                                </div>
                            </div>
                        ))}
                        <div ref={logEndRef} />
                    </div>
                </div>

                {/* Right Column: Coupon List */}
                <div className="bg-[#0c0c0c] border border-white/10 rounded-2xl overflow-hidden shadow-2xl flex flex-col h-[600px]">
                    <div className="bg-gradient-to-r from-purple-900/50 to-blue-900/50 border-b border-white/5 px-4 py-3 flex items-center justify-between">
                        <div className="flex items-center gap-2">
                            <List size={16} className="text-purple-300" />
                            <span className="text-xs font-mono text-purple-200">รายการคูปอง ({COUPONS.length})</span>
                        </div>
                        <span className="text-xs text-purple-300">อัพเดท: {LAST_UPDATE}</span>
                    </div>
                    <div className="flex-1 p-4 overflow-y-auto space-y-1.5 scrollbar-thin scrollbar-thumb-gray-800 scrollbar-track-transparent">
                        {COUPONS.map((coupon, index) => (
                            <div
                                key={coupon}
                                className="bg-white/5 hover:bg-white/10 border border-white/5 px-3 py-2 rounded-lg font-mono text-sm flex items-center gap-2 transition-colors"
                            >
                                <span className="text-gray-500 text-xs w-6">{index + 1}.</span>
                                <span className="text-yellow-300 flex-1">{coupon}</span>
                            </div>
                        ))}
                    </div>
                </div>

            </div>
        </main>
    );
}
