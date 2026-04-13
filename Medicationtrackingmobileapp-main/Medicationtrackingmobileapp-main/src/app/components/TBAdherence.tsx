import { useState, useEffect } from 'react';
import { Users, MessageSquare, MapPin, Award, AlertTriangle, CheckCircle, Calendar, TrendingUp } from 'lucide-react';
import { Button } from './ui/button';
import { Input } from './ui/input';
import { Label } from './ui/label';
import { Badge } from './ui/badge';
import { Progress } from './ui/progress';
import { Tabs, TabsContent, TabsList, TabsTrigger } from './ui/tabs';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from './ui/dialog';

interface Patient {
  id: string;
  name: string;
  phone: string;
  address: string;
  startDate: string;
  treatmentLength: number;
  assignedWorker: string;
  riskLevel: 'Low' | 'Medium' | 'High';
}

interface CheckIn {
  id: string;
  patientId: string;
  date: string;
  medicationTaken: boolean;
  sideEffects: string;
  workerNotes: string;
  location?: string;
}

interface SMSReminder {
  id: string;
  patientId: string;
  message: string;
  sentDate: string;
  status: 'sent' | 'delivered' | 'failed';
}

export default function TBAdherence({ user }: { user: any }) {
  const isHealthWorker = user.role === 'health_worker' || user.role === 'doctor';
  const [patients, setPatients] = useState<Patient[]>([]);
  const [checkIns, setCheckIns] = useState<CheckIn[]>([]);
  const [reminders, setReminders] = useState<SMSReminder[]>([]);
  const [selectedPatient, setSelectedPatient] = useState<Patient | null>(null);
  const [isAddPatientOpen, setIsAddPatientOpen] = useState(false);
  const [isCheckInOpen, setIsCheckInOpen] = useState(false);
  const [points, setPoints] = useState(0);

  const [newPatient, setNewPatient] = useState({
    name: '',
    phone: '',
    address: '',
    startDate: new Date().toISOString().split('T')[0],
    treatmentLength: 180
  });

  const [checkInForm, setCheckInForm] = useState({
    medicationTaken: true,
    sideEffects: '',
    workerNotes: '',
    location: ''
  });

  useEffect(() => {
    loadData();
  }, []);

  const loadData = () => {
    const storedPatients = JSON.parse(localStorage.getItem('tbPatients') || '[]');
    const storedCheckIns = JSON.parse(localStorage.getItem('tbCheckIns') || '[]');
    const storedReminders = JSON.parse(localStorage.getItem('tbReminders') || '[]');
    const storedPoints = localStorage.getItem(`tbPoints_${user.id}`) || '0';

    if (isHealthWorker) {
      setPatients(storedPatients);
      setCheckIns(storedCheckIns);
    } else {
      const userPatient = storedPatients.find((p: Patient) => p.id === user.id);
      if (userPatient) {
        setPatients([userPatient]);
        setCheckIns(storedCheckIns.filter((c: CheckIn) => c.patientId === user.id));
      }
    }

    setReminders(storedReminders);
    setPoints(parseInt(storedPoints));
  };

  const addPatient = () => {
    if (!newPatient.name || !newPatient.phone) return;

    const riskLevels: ('Low' | 'Medium' | 'High')[] = ['Low', 'Medium', 'High'];
    const patient: Patient = {
      id: Date.now().toString(),
      ...newPatient,
      assignedWorker: user.name,
      riskLevel: riskLevels[Math.floor(Math.random() * 3)]
    };

    const updated = [...patients, patient];
    setPatients(updated);

    const allPatients = JSON.parse(localStorage.getItem('tbPatients') || '[]');
    localStorage.setItem('tbPatients', JSON.stringify([...allPatients, patient]));

    sendSMSReminder(patient.id, `Welcome ${patient.name}! Your TB treatment has been registered. Take your medication daily at the same time. We're here to support you.`);

    setNewPatient({
      name: '',
      phone: '',
      address: '',
      startDate: new Date().toISOString().split('T')[0],
      treatmentLength: 180
    });
    setIsAddPatientOpen(false);
  };

  const submitCheckIn = () => {
    if (!selectedPatient) return;

    const checkIn: CheckIn = {
      id: Date.now().toString(),
      patientId: selectedPatient.id,
      date: new Date().toISOString(),
      ...checkInForm
    };

    const updated = [...checkIns, checkIn];
    setCheckIns(updated);

    const allCheckIns = JSON.parse(localStorage.getItem('tbCheckIns') || '[]');
    localStorage.setItem('tbCheckIns', JSON.stringify([...allCheckIns, checkIn]));

    if (!isHealthWorker && checkInForm.medicationTaken) {
      const newPoints = points + 10;
      setPoints(newPoints);
      localStorage.setItem(`tbPoints_${user.id}`, newPoints.toString());
    }

    setCheckInForm({
      medicationTaken: true,
      sideEffects: '',
      workerNotes: '',
      location: ''
    });
    setIsCheckInOpen(false);
  };

  const sendSMSReminder = (patientId: string, message: string) => {
    const reminder: SMSReminder = {
      id: Date.now().toString(),
      patientId,
      message,
      sentDate: new Date().toISOString(),
      status: 'delivered'
    };

    const updated = [...reminders, reminder];
    setReminders(updated);

    const allReminders = JSON.parse(localStorage.getItem('tbReminders') || '[]');
    localStorage.setItem('tbReminders', JSON.stringify([...allReminders, reminder]));
  };

  const getAdherenceRate = (patientId: string) => {
    const patientCheckIns = checkIns.filter(c => c.patientId === patientId);
    if (patientCheckIns.length === 0) return 0;

    const takenCount = patientCheckIns.filter(c => c.medicationTaken).length;
    return Math.round((takenCount / patientCheckIns.length) * 100);
  };

  const getProgressDays = (patient: Patient) => {
    const start = new Date(patient.startDate);
    const now = new Date();
    const diffTime = Math.abs(now.getTime() - start.getTime());
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
    return Math.min(diffDays, patient.treatmentLength);
  };

  const getRiskBadgeColor = (risk: string) => {
    const colors = {
      'Low': 'bg-green-100 text-green-700',
      'Medium': 'bg-yellow-100 text-yellow-700',
      'High': 'bg-red-100 text-red-700'
    };
    return colors[risk as keyof typeof colors];
  };

  const atRiskPatients = patients.filter(p => {
    const adherence = getAdherenceRate(p.id);
    return adherence < 80 || p.riskLevel === 'High';
  });

  if (!isHealthWorker) {
    const myPatient = patients[0];
    const myCheckIns = checkIns;
    const adherenceRate = myPatient ? getAdherenceRate(myPatient.id) : 0;
    const progressDays = myPatient ? getProgressDays(myPatient) : 0;
    const progressPercent = myPatient ? Math.round((progressDays / myPatient.treatmentLength) * 100) : 0;

    return (
      <div className="space-y-6">
        <div>
          <h2 className="text-2xl font-bold text-slate-900">TB Treatment Adherence</h2>
          <p className="text-slate-600">Track your treatment progress</p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="bg-white rounded-lg p-6 border border-slate-200">
            <div className="flex items-center gap-3 mb-2">
              <div className="w-10 h-10 bg-blue-100 rounded-lg flex items-center justify-center">
                <Calendar className="w-5 h-5 text-blue-600" />
              </div>
              <div>
                <p className="text-2xl font-bold text-slate-900">{progressDays}</p>
                <p className="text-sm text-slate-600">Days Completed</p>
              </div>
            </div>
          </div>

          <div className="bg-white rounded-lg p-6 border border-slate-200">
            <div className="flex items-center gap-3 mb-2">
              <div className="w-10 h-10 bg-green-100 rounded-lg flex items-center justify-center">
                <TrendingUp className="w-5 h-5 text-green-600" />
              </div>
              <div>
                <p className="text-2xl font-bold text-slate-900">{adherenceRate}%</p>
                <p className="text-sm text-slate-600">Adherence Rate</p>
              </div>
            </div>
          </div>

          <div className="bg-white rounded-lg p-6 border border-slate-200">
            <div className="flex items-center gap-3 mb-2">
              <div className="w-10 h-10 bg-purple-100 rounded-lg flex items-center justify-center">
                <Award className="w-5 h-5 text-purple-600" />
              </div>
              <div>
                <p className="text-2xl font-bold text-slate-900">{points}</p>
                <p className="text-sm text-slate-600">Reward Points</p>
              </div>
            </div>
          </div>
        </div>

        <div className="bg-white rounded-lg p-6 border border-slate-200">
          <h3 className="font-semibold text-slate-900 mb-4">Treatment Progress</h3>
          <div className="space-y-4">
            <div>
              <div className="flex justify-between mb-2">
                <span className="text-sm text-slate-600">Overall Progress</span>
                <span className="text-sm font-medium text-slate-900">{progressPercent}%</span>
              </div>
              <Progress value={progressPercent} />
              <p className="text-xs text-slate-500 mt-2">
                {progressDays} of {myPatient?.treatmentLength || 180} days completed
              </p>
            </div>

            <Button
              onClick={() => {
                setSelectedPatient(myPatient);
                setIsCheckInOpen(true);
              }}
              className="w-full gap-2"
            >
              <CheckCircle className="w-4 h-4" />
              Daily Check-In
            </Button>
          </div>
        </div>

        <div className="bg-white rounded-lg p-6 border border-slate-200">
          <h3 className="font-semibold text-slate-900 mb-4">Recent SMS Reminders</h3>
          <div className="space-y-3">
            {reminders
              .filter(r => r.patientId === user.id)
              .slice(0, 5)
              .map((reminder) => (
                <div key={reminder.id} className="flex gap-3 p-3 bg-slate-50 rounded-lg">
                  <MessageSquare className="w-5 h-5 text-blue-600 flex-shrink-0 mt-0.5" />
                  <div className="flex-1">
                    <p className="text-sm text-slate-900">{reminder.message}</p>
                    <p className="text-xs text-slate-500 mt-1">
                      {new Date(reminder.sentDate).toLocaleString()}
                    </p>
                  </div>
                  <Badge variant="secondary" className="bg-green-100 text-green-700">
                    {reminder.status}
                  </Badge>
                </div>
              ))}
          </div>
        </div>

        <Dialog open={isCheckInOpen} onOpenChange={setIsCheckInOpen}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Daily Check-In</DialogTitle>
            </DialogHeader>
            <div className="space-y-4 py-4">
              <div className="flex items-center gap-3 p-4 bg-blue-50 rounded-lg">
                <Award className="w-5 h-5 text-blue-600" />
                <p className="text-sm text-blue-900">
                  Complete your check-in to earn 10 reward points!
                </p>
              </div>

              <div className="space-y-2">
                <div className="flex items-center gap-2">
                  <input
                    type="checkbox"
                    id="medication"
                    checked={checkInForm.medicationTaken}
                    onChange={(e) => setCheckInForm({ ...checkInForm, medicationTaken: e.target.checked })}
                    className="w-4 h-4"
                  />
                  <Label htmlFor="medication">I took my medication today</Label>
                </div>
              </div>

              <div className="space-y-2">
                <Label>Any Side Effects? (Optional)</Label>
                <Input
                  placeholder="Describe any side effects..."
                  value={checkInForm.sideEffects}
                  onChange={(e) => setCheckInForm({ ...checkInForm, sideEffects: e.target.value })}
                />
              </div>

              <Button onClick={submitCheckIn} className="w-full">
                Submit Check-In
              </Button>
            </div>
          </DialogContent>
        </Dialog>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold text-slate-900">TB Treatment Adherence</h2>
          <p className="text-slate-600">Health Worker Dashboard</p>
        </div>
        <Dialog open={isAddPatientOpen} onOpenChange={setIsAddPatientOpen}>
          <DialogTrigger asChild>
            <Button className="gap-2">
              <Users className="w-4 h-4" />
              Add Patient
            </Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Register New Patient</DialogTitle>
            </DialogHeader>
            <div className="space-y-4 py-4">
              <div className="space-y-2">
                <Label>Patient Name</Label>
                <Input
                  placeholder="Full name"
                  value={newPatient.name}
                  onChange={(e) => setNewPatient({ ...newPatient, name: e.target.value })}
                />
              </div>
              <div className="space-y-2">
                <Label>Phone Number</Label>
                <Input
                  placeholder="+1234567890"
                  value={newPatient.phone}
                  onChange={(e) => setNewPatient({ ...newPatient, phone: e.target.value })}
                />
              </div>
              <div className="space-y-2">
                <Label>Address</Label>
                <Input
                  placeholder="Home address"
                  value={newPatient.address}
                  onChange={(e) => setNewPatient({ ...newPatient, address: e.target.value })}
                />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label>Start Date</Label>
                  <Input
                    type="date"
                    value={newPatient.startDate}
                    onChange={(e) => setNewPatient({ ...newPatient, startDate: e.target.value })}
                  />
                </div>
                <div className="space-y-2">
                  <Label>Treatment Length (days)</Label>
                  <Input
                    type="number"
                    value={newPatient.treatmentLength}
                    onChange={(e) => setNewPatient({ ...newPatient, treatmentLength: parseInt(e.target.value) })}
                  />
                </div>
              </div>
              <Button onClick={addPatient} className="w-full">
                Register Patient
              </Button>
            </div>
          </DialogContent>
        </Dialog>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <div className="bg-white rounded-lg p-6 border border-slate-200">
          <div className="flex items-center gap-3 mb-2">
            <div className="w-10 h-10 bg-blue-100 rounded-lg flex items-center justify-center">
              <Users className="w-5 h-5 text-blue-600" />
            </div>
            <div>
              <p className="text-2xl font-bold text-slate-900">{patients.length}</p>
              <p className="text-sm text-slate-600">Total Patients</p>
            </div>
          </div>
        </div>

        <div className="bg-white rounded-lg p-6 border border-slate-200">
          <div className="flex items-center gap-3 mb-2">
            <div className="w-10 h-10 bg-red-100 rounded-lg flex items-center justify-center">
              <AlertTriangle className="w-5 h-5 text-red-600" />
            </div>
            <div>
              <p className="text-2xl font-bold text-slate-900">{atRiskPatients.length}</p>
              <p className="text-sm text-slate-600">At Risk</p>
            </div>
          </div>
        </div>

        <div className="bg-white rounded-lg p-6 border border-slate-200">
          <div className="flex items-center gap-3 mb-2">
            <div className="w-10 h-10 bg-green-100 rounded-lg flex items-center justify-center">
              <CheckCircle className="w-5 h-5 text-green-600" />
            </div>
            <div>
              <p className="text-2xl font-bold text-slate-900">{checkIns.length}</p>
              <p className="text-sm text-slate-600">Total Check-Ins</p>
            </div>
          </div>
        </div>

        <div className="bg-white rounded-lg p-6 border border-slate-200">
          <div className="flex items-center gap-3 mb-2">
            <div className="w-10 h-10 bg-purple-100 rounded-lg flex items-center justify-center">
              <MessageSquare className="w-5 h-5 text-purple-600" />
            </div>
            <div>
              <p className="text-2xl font-bold text-slate-900">{reminders.length}</p>
              <p className="text-sm text-slate-600">SMS Sent</p>
            </div>
          </div>
        </div>
      </div>

      <Tabs defaultValue="all" className="w-full">
        <TabsList>
          <TabsTrigger value="all">All Patients</TabsTrigger>
          <TabsTrigger value="risk">At Risk</TabsTrigger>
          <TabsTrigger value="checkIns">Check-Ins</TabsTrigger>
        </TabsList>

        <TabsContent value="all" className="mt-6">
          <div className="bg-white rounded-lg border border-slate-200 overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead className="bg-slate-50">
                  <tr className="border-b border-slate-200">
                    <th className="text-left py-3 px-4 text-sm font-medium text-slate-600">Patient</th>
                    <th className="text-left py-3 px-4 text-sm font-medium text-slate-600">Phone</th>
                    <th className="text-left py-3 px-4 text-sm font-medium text-slate-600">Progress</th>
                    <th className="text-left py-3 px-4 text-sm font-medium text-slate-600">Adherence</th>
                    <th className="text-left py-3 px-4 text-sm font-medium text-slate-600">Risk Level</th>
                    <th className="text-left py-3 px-4 text-sm font-medium text-slate-600">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {patients.map((patient) => {
                    const adherence = getAdherenceRate(patient.id);
                    const progress = getProgressDays(patient);
                    const progressPercent = Math.round((progress / patient.treatmentLength) * 100);

                    return (
                      <tr key={patient.id} className="border-b border-slate-100">
                        <td className="py-3 px-4">
                          <div>
                            <p className="font-medium text-slate-900">{patient.name}</p>
                            <p className="text-xs text-slate-500">{patient.address}</p>
                          </div>
                        </td>
                        <td className="py-3 px-4 text-sm text-slate-600">{patient.phone}</td>
                        <td className="py-3 px-4">
                          <div className="w-24">
                            <Progress value={progressPercent} />
                            <p className="text-xs text-slate-500 mt-1">{progressPercent}%</p>
                          </div>
                        </td>
                        <td className="py-3 px-4 text-sm text-slate-900">{adherence}%</td>
                        <td className="py-3 px-4">
                          <Badge className={getRiskBadgeColor(patient.riskLevel)}>
                            {patient.riskLevel}
                          </Badge>
                        </td>
                        <td className="py-3 px-4">
                          <div className="flex gap-2">
                            <Button
                              onClick={() => {
                                setSelectedPatient(patient);
                                setIsCheckInOpen(true);
                              }}
                              variant="outline"
                              size="sm"
                            >
                              Check-In
                            </Button>
                            <Button
                              onClick={() => sendSMSReminder(patient.id, `Reminder: Time to take your TB medication. Stay consistent! - ${user.name}`)}
                              variant="outline"
                              size="sm"
                              className="gap-2"
                            >
                              <MessageSquare className="w-4 h-4" />
                              SMS
                            </Button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </TabsContent>

        <TabsContent value="risk" className="mt-6">
          <div className="bg-white rounded-lg p-6 border border-slate-200">
            <h3 className="font-semibold text-slate-900 mb-4">Patients Requiring Attention</h3>
            <div className="space-y-3">
              {atRiskPatients.map((patient) => {
                const adherence = getAdherenceRate(patient.id);
                return (
                  <div key={patient.id} className="flex items-center justify-between p-4 bg-red-50 border border-red-200 rounded-lg">
                    <div className="flex-1">
                      <div className="flex items-center gap-2 mb-1">
                        <p className="font-medium text-slate-900">{patient.name}</p>
                        <Badge className="bg-red-100 text-red-700">
                          {patient.riskLevel} Risk
                        </Badge>
                      </div>
                      <p className="text-sm text-slate-600">
                        Adherence: {adherence}% • Phone: {patient.phone}
                      </p>
                    </div>
                    <Button
                      onClick={() => sendSMSReminder(patient.id, `URGENT: We noticed you may need support with your TB treatment. Please contact us at your earliest convenience. - ${user.name}`)}
                      variant="destructive"
                      size="sm"
                      className="gap-2"
                    >
                      <MessageSquare className="w-4 h-4" />
                      Send Alert
                    </Button>
                  </div>
                );
              })}
            </div>
          </div>
        </TabsContent>

        <TabsContent value="checkIns" className="mt-6">
          <div className="bg-white rounded-lg p-6 border border-slate-200">
            <h3 className="font-semibold text-slate-900 mb-4">Recent Check-Ins</h3>
            <div className="space-y-3">
              {checkIns.slice(0, 10).map((checkIn) => {
                const patient = patients.find(p => p.id === checkIn.patientId);
                return (
                  <div key={checkIn.id} className="p-4 border border-slate-200 rounded-lg">
                    <div className="flex items-center justify-between mb-2">
                      <p className="font-medium text-slate-900">{patient?.name}</p>
                      <Badge variant={checkIn.medicationTaken ? 'default' : 'destructive'}>
                        {checkIn.medicationTaken ? 'Medication Taken' : 'Missed'}
                      </Badge>
                    </div>
                    <p className="text-sm text-slate-600 mb-1">
                      {new Date(checkIn.date).toLocaleString()}
                    </p>
                    {checkIn.sideEffects && (
                      <p className="text-sm text-slate-700 mt-2">
                        Side effects: {checkIn.sideEffects}
                      </p>
                    )}
                    {checkIn.workerNotes && (
                      <p className="text-sm text-slate-700 mt-2">
                        Notes: {checkIn.workerNotes}
                      </p>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </TabsContent>
      </Tabs>

      <Dialog open={isCheckInOpen} onOpenChange={setIsCheckInOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Patient Check-In: {selectedPatient?.name}</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <div className="flex items-center gap-2">
                <input
                  type="checkbox"
                  id="worker-medication"
                  checked={checkInForm.medicationTaken}
                  onChange={(e) => setCheckInForm({ ...checkInForm, medicationTaken: e.target.checked })}
                  className="w-4 h-4"
                />
                <Label htmlFor="worker-medication">Patient took medication</Label>
              </div>
            </div>

            <div className="space-y-2">
              <Label>Side Effects</Label>
              <Input
                placeholder="Any reported side effects..."
                value={checkInForm.sideEffects}
                onChange={(e) => setCheckInForm({ ...checkInForm, sideEffects: e.target.value })}
              />
            </div>

            <div className="space-y-2">
              <Label>Worker Notes</Label>
              <Input
                placeholder="Your observations..."
                value={checkInForm.workerNotes}
                onChange={(e) => setCheckInForm({ ...checkInForm, workerNotes: e.target.value })}
              />
            </div>

            <div className="space-y-2">
              <Label>Location (Optional)</Label>
              <div className="flex gap-2">
                <Input
                  placeholder="GPS coordinates or address"
                  value={checkInForm.location}
                  onChange={(e) => setCheckInForm({ ...checkInForm, location: e.target.value })}
                />
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setCheckInForm({ ...checkInForm, location: '12.9716° N, 77.5946° E' })}
                >
                  <MapPin className="w-4 h-4" />
                </Button>
              </div>
            </div>

            <Button onClick={submitCheckIn} className="w-full">
              Submit Check-In
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
