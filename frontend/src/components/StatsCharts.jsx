import {
  Bar,
  BarChart,
  CartesianGrid,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
  Cell,
} from "recharts";

const colors = ["#4ade80", "#3b4c79", "#6ee7b7", "#0b1021"];

export default function StatsCharts({ ageBuckets = [], genderCounts = {} }) {
  const genderData = Object.entries(genderCounts).map(([name, value]) => ({ name, value }));

  return (
    <div className="space-y-4">
      <h3 className="text-lg font-semibold">Cohort stats</h3>
      <div className="grid grid-cols-1 gap-4">
        <div className="h-56">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={ageBuckets}>
              <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
              <XAxis dataKey="label" stroke="#1e293b" />
              <YAxis allowDecimals={false} stroke="#1e293b" />
              <Tooltip />
              <Bar dataKey="count" fill="#3b4c79" radius={[6, 6, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
        <div className="h-56">
          <ResponsiveContainer width="100%" height="100%">
            <PieChart>
              <Pie dataKey="value" data={genderData} cx="50%" cy="50%" outerRadius={70} label>
                {genderData.map((entry, index) => (
                  <Cell key={`cell-${index}`} fill={colors[index % colors.length]} />
                ))}
              </Pie>
              <Tooltip />
            </PieChart>
          </ResponsiveContainer>
        </div>
      </div>
    </div>
  );
}
