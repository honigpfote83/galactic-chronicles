"use client";

import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
} from "recharts";
import { ProgressionPoint } from "@/lib/stats";

export default function VpProgressionChart({
  data,
  series,
}: {
  data: ProgressionPoint[];
  series: { name: string; color: string }[];
}) {
  return (
    <ResponsiveContainer width="100%" height={320}>
      <LineChart data={data} margin={{ top: 10, right: 20, bottom: 5, left: -10 }}>
        <CartesianGrid strokeDasharray="3 3" />
        <XAxis
          dataKey="round"
          label={{ value: "Round", position: "insideBottom", offset: -3, fill: "#9fa6c9" }}
        />
        <YAxis allowDecimals={false} />
        <Tooltip
          contentStyle={{
            background: "#0a0e21",
            border: "1px solid rgba(138,79,255,0.4)",
            borderRadius: 8,
            color: "#e6e9f5",
          }}
        />
        <Legend />
        {series.map((s) => (
          <Line
            key={s.name}
            type="monotone"
            dataKey={s.name}
            stroke={s.color}
            strokeWidth={2.5}
            dot={{ r: 2 }}
            activeDot={{ r: 5 }}
          />
        ))}
      </LineChart>
    </ResponsiveContainer>
  );
}
