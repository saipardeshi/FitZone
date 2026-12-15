import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  LabelList,
  Line,
  LineChart,
  Pie,
  PieChart,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import { CHART } from '../../lib/constants'
import { formatDate } from '../../lib/dates'
import { num, rupees } from '../../lib/format'
import { ChartTooltip } from './ChartTooltip'

/*
 * Chart conventions (dark theme):
 * - one y-axis per chart, solid hairline horizontal grid, recessive axes
 * - thin marks: bars at most 24 px wide with 4 px rounded tops, 2 px lines, 8 px markers
 * - goal lines are 1.5 px dashed, secondary ink, labelled with name and number
 * - a single series has no legend (the card title names it)
 */

const axisProps = {
  tick: CHART.tick,
  tickLine: false,
  axisLine: { stroke: CHART.axis },
}

const tooltipDate = (label) => (label ? formatDate(label, { weekday: 'short', day: 'numeric', month: 'short' }) : '')

/** X tick: weekday for a week, day of month for longer ranges. */
const dayTick = (short) => (iso) => (short ? formatDate(iso, { weekday: 'short' }) : String(Number(iso.slice(8))))

function goalLine(value, label) {
  return (
    <ReferenceLine
      y={value}
      stroke={CHART.ink2}
      strokeDasharray="6 4"
      strokeWidth={1.5}
      ifOverflow="extendDomain"
      label={{ value: `${label} ${num(value)}`, position: 'insideTopRight', fill: CHART.ink2, fontSize: 12, dy: -2 }}
    />
  )
}

/** Daily calories as bars against the calorie goal. */
export function CaloriesChart({ days, target, height = 240 }) {
  const short = days.length <= 8
  return (
    <ResponsiveContainer width="100%" height={height}>
      <BarChart data={days} margin={{ top: 18, right: 8, bottom: 0, left: -8 }}>
        <CartesianGrid vertical={false} stroke={CHART.grid} />
        <XAxis dataKey="date" {...axisProps} tickFormatter={dayTick(short)} minTickGap={8} />
        <YAxis {...axisProps} axisLine={false} width={48} tickFormatter={(v) => num(v)} />
        <Tooltip
          cursor={{ fill: 'rgb(255 255 255 / 0.04)' }}
          content={(props) => <ChartTooltip {...props} title={tooltipDate} format={(v) => `${num(v)} kcal`} />}
        />
        {target > 0 && goalLine(target, 'Goal')}
        <Bar dataKey="calories" name="Calories" fill={CHART.lime} radius={[4, 4, 0, 0]} maxBarSize={24} />
      </BarChart>
    </ResponsiveContainer>
  )
}

/**
 * One measure over time (protein, weight...). `area` adds a 10% fill under the line;
 * leave it off when the axis doesn't start at zero (weight).
 */
export function TrendChart({ data, dataKey, name, color, goal, goalLabel = 'Goal', unit = '', area = false, zeroBased = true, height = 220 }) {
  const short = data.length <= 8
  const showDots = data.filter((d) => d[dataKey] != null).length <= 14
  const dot = showDots ? { r: 4, fill: color, stroke: CHART.surface, strokeWidth: 2 } : false
  const common = (
    <>
      <CartesianGrid vertical={false} stroke={CHART.grid} />
      <XAxis dataKey="date" {...axisProps} tickFormatter={dayTick(short)} minTickGap={8} />
      <YAxis
        {...axisProps}
        axisLine={false}
        width={44}
        tickFormatter={(v) => num(v, 1)}
        domain={zeroBased ? [0, 'auto'] : [(min) => Math.floor(min - 1), (max) => Math.ceil(max + 1)]}
        allowDecimals={!zeroBased}
      />
      <Tooltip
        cursor={{ stroke: CHART.axis, strokeWidth: 1 }}
        content={(props) => <ChartTooltip {...props} title={tooltipDate} format={(v) => `${num(v, 1)}${unit}`} />}
      />
      {goal > 0 && goalLine(goal, goalLabel)}
    </>
  )
  const margin = { top: 18, right: 8, bottom: 0, left: -8 }

  if (area) {
    return (
      <ResponsiveContainer width="100%" height={height}>
        <AreaChart data={data} margin={margin}>
          {common}
          <Area
            type="monotone"
            dataKey={dataKey}
            name={name}
            stroke={color}
            strokeWidth={2}
            fill={color}
            fillOpacity={0.1}
            dot={dot}
            activeDot={{ r: 5, fill: color, stroke: CHART.surface, strokeWidth: 2 }}
            connectNulls
          />
        </AreaChart>
      </ResponsiveContainer>
    )
  }
  return (
    <ResponsiveContainer width="100%" height={height}>
      <LineChart data={data} margin={margin}>
        {common}
        <Line
          type="monotone"
          dataKey={dataKey}
          name={name}
          stroke={color}
          strokeWidth={2}
          dot={dot}
          activeDot={{ r: 5, fill: color, stroke: CHART.surface, strokeWidth: 2 }}
          connectNulls
        />
      </LineChart>
    </ResponsiveContainer>
  )
}

/**
 * Donut of spending by category with the total in the middle.
 * `data`: [{ id, label, color, amount }] in the fixed category order.
 */
export function ExpenseDonut({ data, total, size = 200, centerLabel = 'Total' }) {
  const slices = data.filter((d) => Number(d.amount) > 0)
  return (
    <div className="relative mx-auto" style={{ width: size, height: size }}>
      <ResponsiveContainer width="100%" height="100%">
        <PieChart>
          <Pie
            data={slices.length ? slices : [{ id: 'none', label: 'Nothing yet', amount: 1, color: 'rgb(255 255 255 / 0.07)' }]}
            dataKey="amount"
            nameKey="label"
            innerRadius="70%"
            outerRadius="100%"
            stroke={CHART.surface}
            strokeWidth={2}
            cornerRadius={4}
            startAngle={90}
            endAngle={-270}
            animationDuration={900}
          >
            {(slices.length ? slices : [{ id: 'none', color: 'rgb(255 255 255 / 0.07)' }]).map((d) => (
              <Cell key={d.id} fill={d.color} />
            ))}
          </Pie>
          {slices.length > 0 && <Tooltip content={(props) => <ChartTooltip {...props} title={() => 'Spent'} format={(v) => rupees(v)} />} />}
        </PieChart>
      </ResponsiveContainer>
      <div className="pointer-events-none absolute inset-0 grid grid-cols-1 place-items-center text-center">
        <div>
          <p className="text-xs text-ink-2">{centerLabel}</p>
          <p className="text-2xl font-semibold tracking-tight">{rupees(total)}</p>
        </div>
      </div>
    </div>
  )
}

/** Horizontal bars by category, labelled at the bar end. `data`: [{ id, label, color, amount }]. */
export function CategoryBars({ data }) {
  const rows = data.filter((d) => Number(d.amount) > 0)
  return (
    <ResponsiveContainer width="100%" height={Math.max(120, rows.length * 40 + 16)}>
      <BarChart data={rows} layout="vertical" margin={{ top: 4, right: 64, bottom: 4, left: 0 }}>
        <XAxis type="number" hide />
        <YAxis type="category" dataKey="label" {...axisProps} axisLine={false} width={112} />
        <Tooltip
          cursor={{ fill: 'rgb(255 255 255 / 0.04)' }}
          content={(props) => <ChartTooltip {...props} title={(label) => label} format={(v) => rupees(v)} />}
        />
        <Bar dataKey="amount" name="Spent" radius={[0, 4, 4, 0]} maxBarSize={18}>
          {rows.map((d) => (
            <Cell key={d.id} fill={d.color} />
          ))}
          <LabelList dataKey="amount" position="right" formatter={(v) => rupees(v)} fill={CHART.ink1} fontSize={12} />
        </Bar>
      </BarChart>
    </ResponsiveContainer>
  )
}
