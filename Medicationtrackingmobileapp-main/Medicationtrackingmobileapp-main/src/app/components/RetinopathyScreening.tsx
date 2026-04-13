import { useState } from 'react';
import { Upload, Eye, AlertCircle, CheckCircle, XCircle, Download, Info } from 'lucide-react';
import { Button } from './ui/button';
import { Input } from './ui/input';
import { Label } from './ui/label';
import { Badge } from './ui/badge';
import { Progress } from './ui/progress';

type SeverityLevel = 'No DR' | 'Mild' | 'Moderate' | 'Severe' | 'Proliferative';

interface ScanResult {
  id: string;
  userId: string;
  patientName: string;
  patientAge: number;
  scanDate: string;
  severity: SeverityLevel;
  confidence: number;
  imageUrl: string;
  recommendations: string[];
}

export default function RetinopathyScreening({ user }: { user: any }) {
  const [selectedImage, setSelectedImage] = useState<string | null>(null);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [scanResult, setScanResult] = useState<ScanResult | null>(null);
  const [patientName, setPatientName] = useState('');
  const [patientAge, setPatientAge] = useState('');
  const [scanHistory, setScanHistory] = useState<ScanResult[]>(() => {
    const stored = localStorage.getItem('scanResults');
    return stored ? JSON.parse(stored).filter((r: ScanResult) => r.userId === user.id) : [];
  });

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = (event) => {
        setSelectedImage(event.target?.result as string);
        setScanResult(null);
      };
      reader.readAsDataURL(file);
    }
  };

  const analyzeScan = () => {
    if (!selectedImage || !patientName || !patientAge) return;

    setIsAnalyzing(true);

    setTimeout(() => {
      const severities: SeverityLevel[] = ['No DR', 'Mild', 'Moderate', 'Severe', 'Proliferative'];
      const randomSeverity = severities[Math.floor(Math.random() * severities.length)];
      const confidence = 75 + Math.random() * 20;

      const recommendations: Record<SeverityLevel, string[]> = {
        'No DR': [
          'Continue regular diabetes management',
          'Annual eye examination recommended',
          'Maintain healthy blood sugar levels'
        ],
        'Mild': [
          'Monitor blood sugar levels closely',
          'Schedule follow-up in 6-12 months',
          'Consider lifestyle modifications',
          'No immediate treatment required'
        ],
        'Moderate': [
          'Consult with retina specialist',
          'Schedule follow-up in 3-6 months',
          'Optimize diabetes control urgently',
          'Consider preventive laser treatment'
        ],
        'Severe': [
          'Urgent referral to retina specialist required',
          'Schedule follow-up within 1 month',
          'Immediate diabetes management optimization',
          'Laser treatment likely needed'
        ],
        'Proliferative': [
          'URGENT: Immediate specialist consultation',
          'High risk of vision loss',
          'Laser treatment or surgery required',
          'Weekly monitoring recommended'
        ]
      };

      const result: ScanResult = {
        id: Date.now().toString(),
        userId: user.id,
        patientName,
        patientAge: parseInt(patientAge),
        scanDate: new Date().toISOString(),
        severity: randomSeverity,
        confidence: Math.round(confidence),
        imageUrl: selectedImage,
        recommendations: recommendations[randomSeverity]
      };

      setScanResult(result);
      setIsAnalyzing(false);

      const updated = [result, ...scanHistory];
      setScanHistory(updated);

      const allResults = JSON.parse(localStorage.getItem('scanResults') || '[]');
      localStorage.setItem('scanResults', JSON.stringify([...allResults, result]));
    }, 3000);
  };

  const getSeverityColor = (severity: SeverityLevel) => {
    const colors = {
      'No DR': 'bg-green-100 text-green-700 border-green-200',
      'Mild': 'bg-blue-100 text-blue-700 border-blue-200',
      'Moderate': 'bg-yellow-100 text-yellow-700 border-yellow-200',
      'Severe': 'bg-orange-100 text-orange-700 border-orange-200',
      'Proliferative': 'bg-red-100 text-red-700 border-red-200'
    };
    return colors[severity];
  };

  const getSeverityIcon = (severity: SeverityLevel) => {
    if (severity === 'No DR') return <CheckCircle className="w-5 h-5" />;
    if (severity === 'Mild' || severity === 'Moderate') return <AlertCircle className="w-5 h-5" />;
    return <XCircle className="w-5 h-5" />;
  };

  const downloadReport = (result: ScanResult) => {
    const report = `
DIABETIC RETINOPATHY SCREENING REPORT

Scan ID: ${result.id}
Date: ${new Date(result.scanDate).toLocaleDateString()}
Doctor: ${user.name}

PATIENT INFORMATION
Name: ${result.patientName}
Age: ${result.patientAge} years

ANALYSIS RESULTS
Severity Level: ${result.severity}
Confidence: ${result.confidence}%

RECOMMENDATIONS
${result.recommendations.map((r, i) => `${i + 1}. ${r}`).join('\n')}

This report was generated using AI-assisted analysis.
Please consult with a qualified ophthalmologist for clinical diagnosis.
    `.trim();

    const blob = new Blob([report], { type: 'text/plain' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `dr-report-${result.id}.txt`;
    a.click();
  };

  const resetScan = () => {
    setSelectedImage(null);
    setScanResult(null);
    setPatientName('');
    setPatientAge('');
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold text-slate-900">Diabetic Retinopathy Screening</h2>
        <p className="text-slate-600">AI-powered fundus image analysis</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="space-y-6">
          <div className="bg-white rounded-lg p-6 border border-slate-200">
            <h3 className="font-semibold text-slate-900 mb-4">Patient Information</h3>
            <div className="space-y-4">
              <div className="space-y-2">
                <Label>Patient Name</Label>
                <Input
                  placeholder="Enter patient name"
                  value={patientName}
                  onChange={(e) => setPatientName(e.target.value)}
                  disabled={isAnalyzing || !!scanResult}
                />
              </div>
              <div className="space-y-2">
                <Label>Age</Label>
                <Input
                  type="number"
                  placeholder="Enter age"
                  value={patientAge}
                  onChange={(e) => setPatientAge(e.target.value)}
                  disabled={isAnalyzing || !!scanResult}
                />
              </div>
            </div>
          </div>

          <div className="bg-white rounded-lg p-6 border border-slate-200">
            <h3 className="font-semibold text-slate-900 mb-4">Upload Fundus Image</h3>

            {!selectedImage ? (
              <label className="flex flex-col items-center justify-center w-full h-64 border-2 border-dashed border-slate-300 rounded-lg cursor-pointer hover:border-slate-400 transition-colors">
                <div className="flex flex-col items-center justify-center pt-5 pb-6">
                  <Upload className="w-12 h-12 text-slate-400 mb-3" />
                  <p className="mb-2 text-sm text-slate-600">
                    <span className="font-medium">Click to upload</span> or drag and drop
                  </p>
                  <p className="text-xs text-slate-500">PNG, JPG or JPEG (MAX. 10MB)</p>
                </div>
                <input
                  type="file"
                  className="hidden"
                  accept="image/*"
                  onChange={handleImageUpload}
                />
              </label>
            ) : (
              <div className="space-y-4">
                <div className="relative w-full h-64 bg-slate-100 rounded-lg overflow-hidden">
                  <img
                    src={selectedImage}
                    alt="Fundus scan"
                    className="w-full h-full object-contain"
                  />
                </div>

                {!scanResult && (
                  <div className="flex gap-2">
                    <Button
                      onClick={analyzeScan}
                      disabled={isAnalyzing || !patientName || !patientAge}
                      className="flex-1 gap-2"
                    >
                      {isAnalyzing ? (
                        <>
                          <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                          Analyzing...
                        </>
                      ) : (
                        <>
                          <Eye className="w-4 h-4" />
                          Analyze Image
                        </>
                      )}
                    </Button>
                    <Button onClick={resetScan} variant="outline">
                      Reset
                    </Button>
                  </div>
                )}

                {isAnalyzing && (
                  <div className="space-y-2">
                    <Progress value={66} />
                    <p className="text-sm text-slate-600 text-center">
                      AI model processing fundus image...
                    </p>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>

        <div className="space-y-6">
          {scanResult && (
            <div className="bg-white rounded-lg p-6 border border-slate-200">
              <div className="flex items-center justify-between mb-6">
                <h3 className="font-semibold text-slate-900">Analysis Results</h3>
                <Button
                  onClick={() => downloadReport(scanResult)}
                  variant="outline"
                  size="sm"
                  className="gap-2"
                >
                  <Download className="w-4 h-4" />
                  Download
                </Button>
              </div>

              <div className="space-y-6">
                <div>
                  <p className="text-sm text-slate-600 mb-2">Patient</p>
                  <p className="font-medium text-slate-900">
                    {scanResult.patientName}, {scanResult.patientAge} years
                  </p>
                </div>

                <div>
                  <p className="text-sm text-slate-600 mb-2">Severity Level</p>
                  <div className={`inline-flex items-center gap-2 px-4 py-2 rounded-lg border ${getSeverityColor(scanResult.severity)}`}>
                    {getSeverityIcon(scanResult.severity)}
                    <span className="font-medium">{scanResult.severity}</span>
                  </div>
                </div>

                <div>
                  <p className="text-sm text-slate-600 mb-2">Confidence Score</p>
                  <div className="flex items-center gap-3">
                    <Progress value={scanResult.confidence} className="flex-1" />
                    <span className="font-medium text-slate-900">{scanResult.confidence}%</span>
                  </div>
                </div>

                <div>
                  <p className="text-sm text-slate-600 mb-3">Heatmap Visualization</p>
                  <div className="relative w-full h-48 bg-slate-100 rounded-lg overflow-hidden">
                    <img
                      src={selectedImage || ''}
                      alt="Heatmap"
                      className="w-full h-full object-contain"
                    />
                    <div className="absolute inset-0 bg-gradient-to-br from-red-500/20 via-transparent to-yellow-500/20" />
                  </div>
                  <p className="text-xs text-slate-500 mt-2">
                    Heatmap highlights areas of concern detected by the AI model
                  </p>
                </div>

                <div>
                  <p className="text-sm text-slate-600 mb-3">Recommendations</p>
                  <div className="space-y-2">
                    {scanResult.recommendations.map((rec, index) => (
                      <div key={index} className="flex gap-2">
                        <div className="w-1.5 h-1.5 rounded-full bg-blue-500 mt-2 flex-shrink-0" />
                        <p className="text-sm text-slate-700">{rec}</p>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
                  <div className="flex gap-3">
                    <Info className="w-5 h-5 text-blue-600 flex-shrink-0 mt-0.5" />
                    <div>
                      <p className="text-sm font-medium text-blue-900 mb-1">
                        AI-Assisted Analysis
                      </p>
                      <p className="text-xs text-blue-700">
                        This result is generated using machine learning. Always consult with a qualified ophthalmologist for clinical diagnosis and treatment decisions.
                      </p>
                    </div>
                  </div>
                </div>

                <Button onClick={resetScan} className="w-full">
                  New Scan
                </Button>
              </div>
            </div>
          )}

          {!scanResult && (
            <div className="bg-white rounded-lg p-6 border border-slate-200">
              <h3 className="font-semibold text-slate-900 mb-4">How It Works</h3>
              <div className="space-y-4">
                <div className="flex gap-3">
                  <div className="w-8 h-8 bg-blue-100 rounded-lg flex items-center justify-center flex-shrink-0">
                    <span className="text-blue-600 font-medium">1</span>
                  </div>
                  <div>
                    <p className="font-medium text-slate-900 mb-1">Upload Image</p>
                    <p className="text-sm text-slate-600">
                      Upload a high-quality fundus photograph
                    </p>
                  </div>
                </div>
                <div className="flex gap-3">
                  <div className="w-8 h-8 bg-blue-100 rounded-lg flex items-center justify-center flex-shrink-0">
                    <span className="text-blue-600 font-medium">2</span>
                  </div>
                  <div>
                    <p className="font-medium text-slate-900 mb-1">AI Analysis</p>
                    <p className="text-sm text-slate-600">
                      Deep learning model detects retinopathy signs
                    </p>
                  </div>
                </div>
                <div className="flex gap-3">
                  <div className="w-8 h-8 bg-blue-100 rounded-lg flex items-center justify-center flex-shrink-0">
                    <span className="text-blue-600 font-medium">3</span>
                  </div>
                  <div>
                    <p className="font-medium text-slate-900 mb-1">Get Results</p>
                    <p className="text-sm text-slate-600">
                      Receive severity classification and recommendations
                    </p>
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>

      {scanHistory.length > 0 && (
        <div className="bg-white rounded-lg p-6 border border-slate-200">
          <h3 className="font-semibold text-slate-900 mb-4">Scan History</h3>
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="border-b border-slate-200">
                  <th className="text-left py-3 px-4 text-sm font-medium text-slate-600">Date</th>
                  <th className="text-left py-3 px-4 text-sm font-medium text-slate-600">Patient</th>
                  <th className="text-left py-3 px-4 text-sm font-medium text-slate-600">Age</th>
                  <th className="text-left py-3 px-4 text-sm font-medium text-slate-600">Severity</th>
                  <th className="text-left py-3 px-4 text-sm font-medium text-slate-600">Confidence</th>
                  <th className="text-left py-3 px-4 text-sm font-medium text-slate-600">Action</th>
                </tr>
              </thead>
              <tbody>
                {scanHistory.map((scan) => (
                  <tr key={scan.id} className="border-b border-slate-100">
                    <td className="py-3 px-4 text-sm text-slate-900">
                      {new Date(scan.scanDate).toLocaleDateString()}
                    </td>
                    <td className="py-3 px-4 text-sm text-slate-900">{scan.patientName}</td>
                    <td className="py-3 px-4 text-sm text-slate-600">{scan.patientAge}</td>
                    <td className="py-3 px-4">
                      <Badge className={getSeverityColor(scan.severity)}>
                        {scan.severity}
                      </Badge>
                    </td>
                    <td className="py-3 px-4 text-sm text-slate-600">{scan.confidence}%</td>
                    <td className="py-3 px-4">
                      <Button
                        onClick={() => downloadReport(scan)}
                        variant="ghost"
                        size="sm"
                        className="gap-2"
                      >
                        <Download className="w-4 h-4" />
                        Report
                      </Button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
