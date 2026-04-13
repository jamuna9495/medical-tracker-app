import { useState, useEffect } from 'react';
import { Plus, Pill, Calendar, TrendingUp, Bell, Check, Download, Flame } from 'lucide-react';
import { Button } from './ui/button';
import { Input } from './ui/input';
import { Label } from './ui/label';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from './ui/dialog';
import { Badge } from './ui/badge';
import { Progress } from './ui/progress';
import { LineChart, Line, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';

interface Medication {
  id: string;
  name: string;
  dosage: string;
  frequency: string;
  time: string;
  startDate: string;
  endDate: string;
  userId: string;
}

interface AdherenceRecord {
  id: string;
  medicationId: string;
  date: string;
  taken: boolean;
  time: string;
}

export default function MedicationTracker({ user }: { user: any }) {
  const [medications, setMedications] = useState<Medication[]>([]);
  const [adherenceRecords, setAdherenceRecords] = useState<AdherenceRecord[]>([]);
  const [isAddOpen, setIsAddOpen] = useState(false);
  const [currentStreak, setCurrentStreak] = useState(0);
  const [newMed, setNewMed] = useState({
    name: '',
    dosage: '',
    frequency: 'daily',
    time: '09:00',
    startDate: new Date().toISOString().split('T')[0],
    endDate: ''
  });

  useEffect(() => {
    loadData();
  }, [user]);

  useEffect(() => {
    calculateStreak();
  }, [adherenceRecords]);

  const loadData = () => {
    const storedMeds = JSON.parse(localStorage.getItem('medications') || '[]');
    const storedAdherence = JSON.parse(localStorage.getItem('adherence') || '[]');
    setMedications(storedMeds.filter((m: Medication) => m.userId === user.id));
    setAdherenceRecords(storedAdherence.filter((a: AdherenceRecord) => {
      const med = storedMeds.find((m: Medication) => m.id === a.medicationId);
      return med?.userId === user.id;
    }));
  };

  const calculateStreak = () => {
    const sortedRecords = [...adherenceRecords]
      .filter(r => r.taken)
      .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());

    let streak = 0;
    let currentDate = new Date();
    currentDate.setHours(0, 0, 0, 0);

    for (let i = 0; i < sortedRecords.length; i++) {
      const recordDate = new Date(sortedRecords[i].date);
      recordDate.setHours(0, 0, 0, 0);

      const daysDiff = Math.floor((currentDate.getTime() - recordDate.getTime()) / (1000 * 60 * 60 * 24));

      if (daysDiff === streak) {
        streak++;
      } else {
        break;
      }
    }

    setCurrentStreak(streak);
  };

  const addMedication = () => {
    if (!newMed.name || !newMed.dosage) return;

    const medication: Medication = {
      id: Date.now().toString(),
      ...newMed,
      userId: user.id
    };

    const updated = [...medications, medication];
    setMedications(updated);

    const allMeds = JSON.parse(localStorage.getItem('medications') || '[]');
    localStorage.setItem('medications', JSON.stringify([...allMeds, medication]));

    setNewMed({
      name: '',
      dosage: '',
      frequency: 'daily',
      time: '09:00',
      startDate: new Date().toISOString().split('T')[0],
      endDate: ''
    });
    setIsAddOpen(false);
  };

  const markAsTaken = (medId: string) => {
    const record: AdherenceRecord = {
      id: Date.now().toString(),
      medicationId: medId,
      date: new Date().toISOString().split('T')[0],
      taken: true,
      time: new Date().toLocaleTimeString()
    };

    const updated = [...adherenceRecords, record];
    setAdherenceRecords(updated);

    const allRecords = JSON.parse(localStorage.getItem('adherence') || '[]');
    localStorage.setItem('adherence', JSON.stringify([...allRecords, record]));
  };

  const isTakenToday = (medId: string) => {
    const today = new Date().toISOString().split('T')[0];
    return adherenceRecords.some(r => r.medicationId === medId && r.date === today && r.taken);
  };

  const getWeeklyData = () => {
    const last7Days = [];
    for (let i = 6; i >= 0; i--) {
      const date = new Date();
      date.setDate(date.getDate() - i);
      const dateStr = date.toISOString().split('T')[0];

      const dayRecords = adherenceRecords.filter(r => r.date === dateStr && r.taken);
      const totalMeds = medications.length;
      const adherenceRate = totalMeds > 0 ? (dayRecords.length / totalMeds) * 100 : 0;

      last7Days.push({
        date: date.toLocaleDateString('en-US', { weekday: 'short' }),
        adherence: Math.round(adherenceRate),
        taken: dayRecords.length
      });
    }
    return last7Days;
  };

  const downloadReport = () => {
    const weeklyData = getWeeklyData();
    const avgAdherence = weeklyData.reduce((acc, d) => acc + d.adherence, 0) / weeklyData.length;

    const report = `
MEDICATION ADHERENCE REPORT
Generated: ${new Date().toLocaleDateString()}
Patient: ${user.name}

CURRENT STATUS
Current Streak: ${currentStreak} days
Active Medications: ${medications.length}
Weekly Average Adherence: ${avgAdherence.toFixed(1)}%

MEDICATIONS
${medications.map(m => `- ${m.name} (${m.dosage}) - ${m.frequency} at ${m.time}`).join('\n')}

WEEKLY ADHERENCE
${weeklyData.map(d => `${d.date}: ${d.adherence}% (${d.taken}/${medications.length})`).join('\n')}
    `.trim();

    const blob = new Blob([report], { type: 'text/plain' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `medication-report-${new Date().toISOString().split('T')[0]}.txt`;
    a.click();
  };

  const weeklyData = getWeeklyData();
  const avgAdherence = weeklyData.reduce((acc, d) => acc + d.adherence, 0) / weeklyData.length || 0;

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold text-slate-900">Medication Tracker</h2>
          <p className="text-slate-600">Manage prescriptions and track adherence</p>
        </div>
        <Dialog open={isAddOpen} onOpenChange={setIsAddOpen}>
          <DialogTrigger asChild>
            <Button className="gap-2">
              <Plus className="w-4 h-4" />
              Add Medication
            </Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Add New Medication</DialogTitle>
            </DialogHeader>
            <div className="space-y-4 py-4">
              <div className="space-y-2">
                <Label>Medication Name</Label>
                <Input
                  placeholder="e.g., Aspirin"
                  value={newMed.name}
                  onChange={(e) => setNewMed({ ...newMed, name: e.target.value })}
                />
              </div>
              <div className="space-y-2">
                <Label>Dosage</Label>
                <Input
                  placeholder="e.g., 100mg"
                  value={newMed.dosage}
                  onChange={(e) => setNewMed({ ...newMed, dosage: e.target.value })}
                />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label>Frequency</Label>
                  <select
                    value={newMed.frequency}
                    onChange={(e) => setNewMed({ ...newMed, frequency: e.target.value })}
                    className="flex h-10 w-full rounded-md border border-slate-200 bg-white px-3 py-2 text-sm"
                  >
                    <option value="daily">Daily</option>
                    <option value="twice-daily">Twice Daily</option>
                    <option value="weekly">Weekly</option>
                  </select>
                </div>
                <div className="space-y-2">
                  <Label>Time</Label>
                  <Input
                    type="time"
                    value={newMed.time}
                    onChange={(e) => setNewMed({ ...newMed, time: e.target.value })}
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label>Start Date</Label>
                  <Input
                    type="date"
                    value={newMed.startDate}
                    onChange={(e) => setNewMed({ ...newMed, startDate: e.target.value })}
                  />
                </div>
                <div className="space-y-2">
                  <Label>End Date (Optional)</Label>
                  <Input
                    type="date"
                    value={newMed.endDate}
                    onChange={(e) => setNewMed({ ...newMed, endDate: e.target.value })}
                  />
                </div>
              </div>
              <Button onClick={addMedication} className="w-full">
                Add Medication
              </Button>
            </div>
          </DialogContent>
        </Dialog>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="bg-white rounded-lg p-6 border border-slate-200">
          <div className="flex items-center gap-3 mb-2">
            <div className="w-10 h-10 bg-orange-100 rounded-lg flex items-center justify-center">
              <Flame className="w-5 h-5 text-orange-600" />
            </div>
            <div>
              <p className="text-2xl font-bold text-slate-900">{currentStreak}</p>
              <p className="text-sm text-slate-600">Day Streak</p>
            </div>
          </div>
        </div>

        <div className="bg-white rounded-lg p-6 border border-slate-200">
          <div className="flex items-center gap-3 mb-2">
            <div className="w-10 h-10 bg-blue-100 rounded-lg flex items-center justify-center">
              <Pill className="w-5 h-5 text-blue-600" />
            </div>
            <div>
              <p className="text-2xl font-bold text-slate-900">{medications.length}</p>
              <p className="text-sm text-slate-600">Active Medications</p>
            </div>
          </div>
        </div>

        <div className="bg-white rounded-lg p-6 border border-slate-200">
          <div className="flex items-center gap-3 mb-2">
            <div className="w-10 h-10 bg-green-100 rounded-lg flex items-center justify-center">
              <TrendingUp className="w-5 h-5 text-green-600" />
            </div>
            <div>
              <p className="text-2xl font-bold text-slate-900">{avgAdherence.toFixed(0)}%</p>
              <p className="text-sm text-slate-600">Weekly Adherence</p>
            </div>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white rounded-lg p-6 border border-slate-200">
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-semibold text-slate-900">Today's Medications</h3>
            <Bell className="w-5 h-5 text-slate-400" />
          </div>
          <div className="space-y-3">
            {medications.length === 0 ? (
              <p className="text-slate-500 text-center py-8">No medications added yet</p>
            ) : (
              medications.map((med) => {
                const taken = isTakenToday(med.id);
                return (
                  <div
                    key={med.id}
                    className="flex items-center justify-between p-4 rounded-lg border border-slate-200 hover:border-slate-300 transition-colors"
                  >
                    <div className="flex-1">
                      <div className="flex items-center gap-2 mb-1">
                        <p className="font-medium text-slate-900">{med.name}</p>
                        {taken && (
                          <Badge variant="secondary" className="bg-green-100 text-green-700">
                            <Check className="w-3 h-3 mr-1" />
                            Taken
                          </Badge>
                        )}
                      </div>
                      <p className="text-sm text-slate-600">
                        {med.dosage} • {med.frequency} • {med.time}
                      </p>
                    </div>
                    {!taken && (
                      <Button
                        onClick={() => markAsTaken(med.id)}
                        size="sm"
                        className="gap-2"
                      >
                        <Check className="w-4 h-4" />
                        Mark Taken
                      </Button>
                    )}
                  </div>
                );
              })
            )}
          </div>
        </div>

        <div className="bg-white rounded-lg p-6 border border-slate-200">
          <h3 className="font-semibold text-slate-900 mb-4">Weekly Adherence</h3>
          <ResponsiveContainer width="100%" height={200}>
            <BarChart data={weeklyData}>
              <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
              <XAxis dataKey="date" tick={{ fontSize: 12 }} />
              <YAxis tick={{ fontSize: 12 }} />
              <Tooltip />
              <Bar dataKey="adherence" fill="#3b82f6" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      <div className="bg-white rounded-lg p-6 border border-slate-200">
        <div className="flex items-center justify-between mb-4">
          <h3 className="font-semibold text-slate-900">Weekly Report</h3>
          <Button onClick={downloadReport} variant="outline" size="sm" className="gap-2">
            <Download className="w-4 h-4" />
            Download Report
          </Button>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr className="border-b border-slate-200">
                <th className="text-left py-3 px-4 text-sm font-medium text-slate-600">Date</th>
                <th className="text-left py-3 px-4 text-sm font-medium text-slate-600">Adherence</th>
                <th className="text-left py-3 px-4 text-sm font-medium text-slate-600">Taken</th>
              </tr>
            </thead>
            <tbody>
              {weeklyData.map((day, index) => (
                <tr key={index} className="border-b border-slate-100">
                  <td className="py-3 px-4 text-sm text-slate-900">{day.date}</td>
                  <td className="py-3 px-4">
                    <div className="flex items-center gap-2">
                      <Progress value={day.adherence} className="w-24" />
                      <span className="text-sm text-slate-600">{day.adherence}%</span>
                    </div>
                  </td>
                  <td className="py-3 px-4 text-sm text-slate-600">
                    {day.taken} / {medications.length}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
