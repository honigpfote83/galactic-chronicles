"use client";

import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Cell,
} from "recharts";

export interface BarDatum {
  label: string;
  value: number;
  color?: string;
}

export default function SimpleBarChart({
  data,
  height = 300,
  suffix = "",
}: {
  data: BarDatum[];
  height?: number;
  suffix?: string;
}) {
  return (
    <ResponsiveContainer width="100%" height={height}>
      <BarChart data={data} margin={{ top: 10, right: 16, bottom: 40, left: -10 }}>
        <CartesianGrid strokeDasharray="3 3" />
        <XAxis
          dataKey="label"
          angle={-30}
          textAnchor="end"
          interval={0}
          height={60}
          tick={{ fontSize: 11 }}
        />
        <YAxis allowDecimals={false} />
        <Tooltip
          formatter={(v: number) => `${v}${suffix}`}
          contentStyle={{
            background: "#0a0e21",
            border: "1px solid rgba(138,79,255,0.4)",
            borderRadius: 8,
            color: "#e6e9f5",
          }}
          cursor={{ fill: "rgba(138,79,255,0.08)" }}
        />
        <Bar dataKey="value" radius={[4, 4, 0, 0]}>
          {data.map((d, i) => (
            <Cell key={i} fill={d.color ?? "#8a4fff"} />
          ))}
        </Bar>
      </BarChart>
    </ResponsiveContainer>
  );
}
