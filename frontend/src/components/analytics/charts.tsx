import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Line,
  LineChart,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip as RechartsTooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { useChartTheme } from '@/hooks';
import { getSeriesColor } from '@/lib/constants';
import { ChartTooltipContent } from './chart-container';

export interface SeriesConfig {
  dataKey: string;
  label: string;
  color?: string;
}

export function TrendLineChart({
  data,
  xKey,
  series,
  ariaLabel,
}: {
  data: Array<Record<string, string | number>>;
  xKey: string;
  series: SeriesConfig[];
  ariaLabel: string;
}) {
  const chartTheme = useChartTheme();

  return (
    <div className="h-full w-full" role="img" aria-label={ariaLabel}>
      <ResponsiveContainer width="100%" height="100%">
        <LineChart data={data} margin={{ top: 8, right: 12, left: -12, bottom: 0 }}>
          <CartesianGrid stroke={chartTheme.grid} strokeDasharray="3 3" vertical={false} />
          <XAxis
            dataKey={xKey}
            tick={{ fill: chartTheme.axis, fontSize: 11 }}
            tickLine={false}
            axisLine={false}
          />
          <YAxis tick={{ fill: chartTheme.axis, fontSize: 11 }} tickLine={false} axisLine={false} />
          <RechartsTooltip content={<ChartTooltipContent />} />
          {series.map((item, idx) => (
            <Line
              key={item.dataKey}
              type="monotone"
              dataKey={item.dataKey}
              name={item.label}
              stroke={item.color ?? getSeriesColor(idx)}
              strokeWidth={2.25}
              dot={false}
              activeDot={{ r: 4 }}
            />
          ))}
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}

export function TrendAreaChart({
  data,
  xKey,
  series,
  ariaLabel,
}: {
  data: Array<Record<string, string | number>>;
  xKey: string;
  series: SeriesConfig[];
  ariaLabel: string;
}) {
  const chartTheme = useChartTheme();

  return (
    <div className="h-full w-full" role="img" aria-label={ariaLabel}>
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart data={data} margin={{ top: 8, right: 12, left: -12, bottom: 0 }}>
          <CartesianGrid stroke={chartTheme.grid} strokeDasharray="3 3" vertical={false} />
          <XAxis
            dataKey={xKey}
            tick={{ fill: chartTheme.axis, fontSize: 11 }}
            tickLine={false}
            axisLine={false}
          />
          <YAxis tick={{ fill: chartTheme.axis, fontSize: 11 }} tickLine={false} axisLine={false} />
          <RechartsTooltip content={<ChartTooltipContent />} />
          {series.map((item, idx) => {
            const stroke = item.color ?? getSeriesColor(idx);
            return (
              <Area
                key={item.dataKey}
                type="monotone"
                dataKey={item.dataKey}
                name={item.label}
                stroke={stroke}
                fill={stroke}
                fillOpacity={0.14}
                strokeWidth={2}
              />
            );
          })}
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}

export function DemandBarChart({
  data,
  xKey,
  yKey,
  valueLabel = 'Postings',
  ariaLabel,
  colorByTech = true,
}: {
  data: Array<Record<string, string | number>>;
  xKey: string;
  yKey: string;
  valueLabel?: string;
  ariaLabel: string;
  colorByTech?: boolean;
}) {
  const chartTheme = useChartTheme();

  return (
    <div className="h-full w-full" role="img" aria-label={ariaLabel}>
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} margin={{ top: 8, right: 8, left: -12, bottom: 0 }}>
          <CartesianGrid stroke={chartTheme.grid} strokeDasharray="3 3" vertical={false} />
          <XAxis
            dataKey={xKey}
            tick={{ fill: chartTheme.axis, fontSize: 11 }}
            tickLine={false}
            axisLine={false}
          />
          <YAxis tick={{ fill: chartTheme.axis, fontSize: 11 }} tickLine={false} axisLine={false} />
          <RechartsTooltip content={<ChartTooltipContent />} />
          <Bar dataKey={yKey} name={valueLabel} radius={[4, 4, 0, 0]} maxBarSize={38}>
            {data.map((entry, idx) => (
              <Cell
                key={`${String(entry[xKey])}-${idx}`}
                fill={
                  colorByTech
                    ? getSeriesColor(idx)
                    : chartTheme.series[idx % chartTheme.series.length]
                }
              />
            ))}
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

export function HorizontalDemandChart({
  data,
  labelKey,
  valueKey,
  valueLabel = 'Postings',
  ariaLabel,
}: {
  data: Array<Record<string, string | number>>;
  labelKey: string;
  valueKey: string;
  valueLabel?: string;
  ariaLabel: string;
}) {
  const chartTheme = useChartTheme();

  return (
    <div className="h-full w-full" role="img" aria-label={ariaLabel}>
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} layout="vertical" margin={{ top: 4, right: 16, left: 12, bottom: 0 }}>
          <CartesianGrid stroke={chartTheme.grid} strokeDasharray="3 3" horizontal={false} />
          <XAxis
            type="number"
            tick={{ fill: chartTheme.axis, fontSize: 11 }}
            tickLine={false}
            axisLine={false}
          />
          <YAxis
            type="category"
            dataKey={labelKey}
            width={118}
            tick={{ fill: chartTheme.axis, fontSize: 11 }}
            tickLine={false}
            axisLine={false}
          />
          <RechartsTooltip content={<ChartTooltipContent />} />
          <Bar dataKey={valueKey} name={valueLabel} radius={[0, 4, 4, 0]} barSize={18}>
            {data.map((entry, idx) => (
              <Cell
                key={`${String(entry[labelKey])}-${idx}`}
                fill={getSeriesColor(idx)}
              />
            ))}
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

export function DistributionPieChart({
  data,
  nameKey,
  valueKey,
  ariaLabel,
}: {
  data: Array<Record<string, string | number>>;
  nameKey: string;
  valueKey: string;
  ariaLabel: string;
}) {
  const chartTheme = useChartTheme();

  return (
    <div className="h-full w-full" role="img" aria-label={ariaLabel}>
      <ResponsiveContainer width="100%" height="100%">
        <PieChart>
          <Pie
            data={data}
            dataKey={valueKey}
            nameKey={nameKey}
            innerRadius="54%"
            outerRadius="82%"
            paddingAngle={2}
          >
            {data.map((entry, idx) => (
              <Cell
                key={`${String(entry[nameKey])}-${idx}`}
                fill={chartTheme.series[idx % chartTheme.series.length]}
              />
            ))}
          </Pie>
          <RechartsTooltip content={<ChartTooltipContent />} />
        </PieChart>
      </ResponsiveContainer>
    </div>
  );
}

export function TechComparisonChart({
  data,
  ariaLabel,
}: {
  data: Array<{
    technology: string;
    currentCount: number;
    previousCount: number;
  }>;
  ariaLabel: string;
}) {
  const chartTheme = useChartTheme();

  return (
    <div className="h-full w-full" role="img" aria-label={ariaLabel}>
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} margin={{ top: 8, right: 12, left: -12, bottom: 0 }}>
          <CartesianGrid stroke={chartTheme.grid} strokeDasharray="3 3" vertical={false} />
          <XAxis
            dataKey="technology"
            tick={{ fill: chartTheme.axis, fontSize: 11 }}
            tickLine={false}
            axisLine={false}
          />
          <YAxis tick={{ fill: chartTheme.axis, fontSize: 11 }} tickLine={false} axisLine={false} />
          <RechartsTooltip content={<ChartTooltipContent />} />
          <Bar
            dataKey="currentCount"
            name="Current Period"
            fill={chartTheme.series[0]}
            radius={[4, 4, 0, 0]}
            maxBarSize={28}
          />
          <Bar
            dataKey="previousCount"
            name="Previous Period"
            fill={chartTheme.series[1]}
            radius={[4, 4, 0, 0]}
            maxBarSize={28}
          />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
