"use client";
import Link from "next/link";

const cards = [
  {
    href: "/score",
    icon: "📝",
    title: "每日交易打分",
    desc: "对当日交易纪律执行情况进行 0-3 分评分，追踪自律表现",
    color: "bg-blue-500",
  },
  {
    href: "/review",
    icon: "🔍",
    title: "每日复盘",
    desc: "记录盈亏、做得好的地方与需要改进的操作",
    color: "bg-emerald-500",
  },
  {
    href: "/rules",
    icon: "⚙️",
    title: "纪律管理",
    desc: "管理交易纪律评分项，支持自定义增删改查",
    color: "bg-violet-500",
  },
];

export default function HomePage() {
  return (
    <div className="max-w-5xl mx-auto px-4 py-10">
      <div className="mb-10">
        <h1 className="text-3xl font-bold text-slate-800 tracking-tight mb-2">
          股市复盘系统
        </h1>
        <p className="text-slate-400 text-base">
          记录每日交易纪律执行情况，持续改进交易水平
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
        {cards.map((card) => (
          <Link
            key={card.href}
            href={card.href}
            className="group bg-white rounded-2xl border border-slate-100 p-6 hover:shadow-lg hover:shadow-slate-200/50 hover:-translate-y-0.5 transition-all duration-300"
          >
            <div
              className={`inline-flex items-center justify-center w-11 h-11 rounded-xl ${card.color} text-white text-lg shadow-md mb-4 group-hover:scale-110 transition-transform duration-300`}
            >
              {card.icon}
            </div>
            <h2 className="font-bold text-slate-800 text-lg mb-1.5">
              {card.title}
            </h2>
            <p className="text-sm text-slate-400 leading-relaxed">
              {card.desc}
            </p>
          </Link>
        ))}
      </div>

      <div className="mt-10 bg-white rounded-2xl border border-slate-100 p-6">
        <h2 className="font-bold text-slate-800 text-lg mb-4">📊 使用指南</h2>
        <div className="space-y-3 text-sm text-slate-500">
          <div className="flex items-start gap-3">
            <span className="inline-flex items-center justify-center w-6 h-6 rounded-full bg-blue-50 text-blue-600 text-xs font-bold shrink-0 mt-0.5">
              1
            </span>
            <p>
              每天收盘后进入「每日打分」，对照交易纪律逐项自评 0-3
              分，并记录违规行为
            </p>
          </div>
          <div className="flex items-start gap-3">
            <span className="inline-flex items-center justify-center w-6 h-6 rounded-full bg-emerald-50 text-emerald-600 text-xs font-bold shrink-0 mt-0.5">
              2
            </span>
            <p>进入「每日复盘」，填写当日盈亏、做得好的地方和最后悔的操作</p>
          </div>
          <div className="flex items-start gap-3">
            <span className="inline-flex items-center justify-center w-6 h-6 rounded-full bg-violet-50 text-violet-600 text-xs font-bold shrink-0 mt-0.5">
              3
            </span>
            <p>定期回顾历史数据，发现自己的交易模式，持续优化纪律执行</p>
          </div>
        </div>
      </div>
    </div>
  );
}
