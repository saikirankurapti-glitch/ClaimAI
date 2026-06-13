// Claim Upload Page — Multi-step wizard
import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { toast } from 'sonner'
import { useQuery, useMutation } from '@tanstack/react-query'
import { Plus, X, ChevronRight, ChevronLeft, Upload, Loader2 } from 'lucide-react'
import api from '@/lib/api'
import type { Hospital, InsuranceCompany, Patient } from '@/types'

const claimSchema = z.object({
  hospital_id: z.string().min(1, 'Hospital required'),
  insurance_company_id: z.string().min(1, 'Insurance required'),
  patient_id: z.string().min(1, 'Patient required'),
  service_date: z.string().min(1, 'Service date required'),
  discharge_date: z.string().optional(),
  total_amount: z.number().positive('Amount must be positive'),
  diagnosis_codes: z.array(z.string()).min(1, 'At least one diagnosis code required'),
  procedure_codes: z.array(z.string()).min(1, 'At least one procedure code required'),
  modifiers: z.array(z.string()).optional(),
  priority: z.enum(['low', 'normal', 'high', 'urgent']),
  notes: z.string().optional(),
})

type ClaimFormData = z.infer<typeof claimSchema>

const STEPS = ['Basic Info', 'Medical Codes', 'Documents', 'Review']

export default function ClaimUploadPage() {
  const navigate = useNavigate()
  const [step, setStep] = useState(0)
  const [diagCode, setDiagCode] = useState('')
  const [procCode, setProcCode] = useState('')
  const [modifier, setModifier] = useState('')
  const [selectedFiles, setSelectedFiles] = useState<File[]>([])
  const [createdClaimId, setCreatedClaimId] = useState<string | null>(null)

  const { register, handleSubmit, watch, setValue, formState: { errors } } = useForm<ClaimFormData>({
    resolver: zodResolver(claimSchema),
    defaultValues: {
      priority: 'normal',
      diagnosis_codes: [],
      procedure_codes: [],
      modifiers: [],
    },
  })

  const diagCodes = watch('diagnosis_codes') || []
  const procCodes = watch('procedure_codes') || []
  const modifiers = watch('modifiers') || []

  const { data: hospitals } = useQuery({
    queryKey: ['hospitals-dropdown'],
    queryFn: () => api.get('/hospitals?per_page=100').then(r => r.data.items as Hospital[]),
  })

  const { data: insurances } = useQuery({
    queryKey: ['insurance-dropdown'],
    queryFn: () => api.get('/insurance-companies?per_page=100').then(r => r.data.items as InsuranceCompany[]),
  })

  const { data: patients } = useQuery({
    queryKey: ['patients-dropdown'],
    queryFn: () => api.get('/patients?per_page=100').then(r => r.data.items as Patient[]),
  })

  const createClaimMutation = useMutation({
    mutationFn: (data: ClaimFormData) => api.post('/claims', data),
    onSuccess: async (resp) => {
      const claimId = resp.data.id
      setCreatedClaimId(claimId)

      // Upload files if any
      for (const file of selectedFiles) {
        const formData = new FormData()
        formData.append('file', file)
        formData.append('document_type', 'other')
        await api.post(`/documents/upload/${claimId}`, formData, {
          headers: { 'Content-Type': 'multipart/form-data' },
        }).catch(() => {})
      }

      toast.success('Claim created successfully!')
      setStep(3) // Review step
    },
    onError: (err: unknown) => {
      toast.error((err as { response?: { data?: { detail?: string } } })?.response?.data?.detail || 'Failed to create claim')
    },
  })

  const addCode = (type: 'diagnosis' | 'procedure' | 'modifier') => {
    if (type === 'diagnosis' && diagCode.trim()) {
      setValue('diagnosis_codes', [...diagCodes, diagCode.trim().toUpperCase()])
      setDiagCode('')
    } else if (type === 'procedure' && procCode.trim()) {
      setValue('procedure_codes', [...procCodes, procCode.trim()])
      setProcCode('')
    } else if (type === 'modifier' && modifier.trim()) {
      setValue('modifiers', [...modifiers, modifier.trim().toUpperCase()])
      setModifier('')
    }
  }

  const removeCode = (type: 'diagnosis' | 'procedure' | 'modifier', index: number) => {
    if (type === 'diagnosis') setValue('diagnosis_codes', diagCodes.filter((_, i) => i !== index))
    else if (type === 'procedure') setValue('procedure_codes', procCodes.filter((_, i) => i !== index))
    else setValue('modifiers', modifiers.filter((_, i) => i !== index))
  }

  const onSubmit = (data: ClaimFormData) => {
    createClaimMutation.mutate(data)
  }

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold">Submit New Claim</h1>
        <p className="text-muted-foreground mt-1">Complete all steps to submit your claim for AI processing</p>
      </div>

      {/* Steps Indicator */}
      <div className="flex items-center gap-2">
        {STEPS.map((s, i) => (
          <div key={s} className="flex items-center gap-2 flex-1">
            <div className={`flex items-center gap-2 ${i <= step ? 'text-foreground' : 'text-muted-foreground'}`}>
              <div className={`w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold flex-shrink-0 ${
                i < step ? 'bg-primary text-primary-foreground' :
                i === step ? 'bg-primary/20 text-primary border border-primary' :
                'bg-muted text-muted-foreground'
              }`}>
                {i < step ? '✓' : i + 1}
              </div>
              <span className="text-sm hidden sm:block">{s}</span>
            </div>
            {i < STEPS.length - 1 && <div className="flex-1 h-px bg-border mx-2" />}
          </div>
        ))}
      </div>

      <form onSubmit={handleSubmit(onSubmit)}>
        {/* Step 0: Basic Info */}
        {step === 0 && (
          <div className="glass-card p-6 space-y-5 animate-fade-in">
            <h2 className="font-semibold">Basic Information</h2>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium mb-1.5">Hospital *</label>
                <select {...register('hospital_id')} className="form-select">
                  <option value="">Select hospital</option>
                  {hospitals?.map(h => <option key={h.id} value={h.id}>{h.name}</option>)}
                </select>
                {errors.hospital_id && <p className="form-error">{errors.hospital_id.message}</p>}
              </div>

              <div>
                <label className="block text-sm font-medium mb-1.5">Insurance Company *</label>
                <select {...register('insurance_company_id')} className="form-select">
                  <option value="">Select insurance</option>
                  {insurances?.map(i => <option key={i.id} value={i.id}>{i.name}</option>)}
                </select>
                {errors.insurance_company_id && <p className="form-error">{errors.insurance_company_id.message}</p>}
              </div>

              <div className="col-span-2">
                <label className="block text-sm font-medium mb-1.5">Patient *</label>
                <select {...register('patient_id')} className="form-select">
                  <option value="">Select patient</option>
                  {patients?.map(p => <option key={p.id} value={p.id}>{p.first_name} {p.last_name} — {p.insurance_member_id || 'No ID'}</option>)}
                </select>
                {errors.patient_id && <p className="form-error">{errors.patient_id.message}</p>}
              </div>

              <div>
                <label className="block text-sm font-medium mb-1.5">Service Date *</label>
                <input type="date" {...register('service_date')} className="form-input" />
                {errors.service_date && <p className="form-error">{errors.service_date.message}</p>}
              </div>

              <div>
                <label className="block text-sm font-medium mb-1.5">Discharge Date</label>
                <input type="date" {...register('discharge_date')} className="form-input" />
              </div>

              <div>
                <label className="block text-sm font-medium mb-1.5">Total Amount ($) *</label>
                <input
                  type="number"
                  step="0.01"
                  {...register('total_amount', { valueAsNumber: true })}
                  placeholder="0.00"
                  className="form-input"
                />
                {errors.total_amount && <p className="form-error">{errors.total_amount.message}</p>}
              </div>

              <div>
                <label className="block text-sm font-medium mb-1.5">Priority</label>
                <select {...register('priority')} className="form-select">
                  <option value="low">Low</option>
                  <option value="normal">Normal</option>
                  <option value="high">High</option>
                  <option value="urgent">Urgent</option>
                </select>
              </div>

              <div className="col-span-2">
                <label className="block text-sm font-medium mb-1.5">Notes</label>
                <textarea {...register('notes')} rows={3} placeholder="Additional notes..." className="form-input resize-none" />
              </div>
            </div>

            <div className="flex justify-end">
              <button type="button" onClick={() => setStep(1)}
                className="btn-primary flex items-center gap-2">
                Next <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}

        {/* Step 1: Medical Codes */}
        {step === 1 && (
          <div className="glass-card p-6 space-y-6 animate-fade-in">
            <h2 className="font-semibold">Medical Codes</h2>

            {/* Diagnosis Codes */}
            <div>
              <label className="block text-sm font-medium mb-2">ICD-10 Diagnosis Codes *</label>
              <div className="flex gap-2 mb-2">
                <input
                  value={diagCode}
                  onChange={e => setDiagCode(e.target.value)}
                  onKeyDown={e => e.key === 'Enter' && (e.preventDefault(), addCode('diagnosis'))}
                  placeholder="e.g. E11.9"
                  className="form-input flex-1"
                />
                <button type="button" onClick={() => addCode('diagnosis')} className="btn-secondary">
                  <Plus className="w-4 h-4" />
                </button>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {diagCodes.map((code, i) => (
                  <span key={i} className="flex items-center gap-1 px-2 py-0.5 bg-blue-500/10 text-blue-400 rounded text-xs font-mono border border-blue-500/20">
                    {code}
                    <button type="button" onClick={() => removeCode('diagnosis', i)} className="hover:text-red-400">
                      <X className="w-3 h-3" />
                    </button>
                  </span>
                ))}
              </div>
              {errors.diagnosis_codes && <p className="form-error">{errors.diagnosis_codes.message}</p>}
            </div>

            {/* Procedure Codes */}
            <div>
              <label className="block text-sm font-medium mb-2">CPT/HCPCS Procedure Codes *</label>
              <div className="flex gap-2 mb-2">
                <input
                  value={procCode}
                  onChange={e => setProcCode(e.target.value)}
                  onKeyDown={e => e.key === 'Enter' && (e.preventDefault(), addCode('procedure'))}
                  placeholder="e.g. 99213"
                  className="form-input flex-1"
                />
                <button type="button" onClick={() => addCode('procedure')} className="btn-secondary">
                  <Plus className="w-4 h-4" />
                </button>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {procCodes.map((code, i) => (
                  <span key={i} className="flex items-center gap-1 px-2 py-0.5 bg-purple-500/10 text-purple-400 rounded text-xs font-mono border border-purple-500/20">
                    {code}
                    <button type="button" onClick={() => removeCode('procedure', i)} className="hover:text-red-400">
                      <X className="w-3 h-3" />
                    </button>
                  </span>
                ))}
              </div>
              {errors.procedure_codes && <p className="form-error">{errors.procedure_codes.message}</p>}
            </div>

            {/* Modifiers */}
            <div>
              <label className="block text-sm font-medium mb-2">Modifiers (optional)</label>
              <div className="flex gap-2 mb-2">
                <input
                  value={modifier}
                  onChange={e => setModifier(e.target.value)}
                  onKeyDown={e => e.key === 'Enter' && (e.preventDefault(), addCode('modifier'))}
                  placeholder="e.g. 25, GT"
                  className="form-input flex-1"
                />
                <button type="button" onClick={() => addCode('modifier')} className="btn-secondary">
                  <Plus className="w-4 h-4" />
                </button>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {modifiers.map((mod, i) => (
                  <span key={i} className="flex items-center gap-1 px-2 py-0.5 bg-yellow-500/10 text-yellow-400 rounded text-xs font-mono border border-yellow-500/20">
                    {mod}
                    <button type="button" onClick={() => removeCode('modifier', i)} className="hover:text-red-400">
                      <X className="w-3 h-3" />
                    </button>
                  </span>
                ))}
              </div>
            </div>

            <div className="flex justify-between">
              <button type="button" onClick={() => setStep(0)} className="btn-ghost flex items-center gap-2">
                <ChevronLeft className="w-4 h-4" /> Back
              </button>
              <button type="button" onClick={() => setStep(2)} className="btn-primary flex items-center gap-2">
                Next <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}

        {/* Step 2: Documents */}
        {step === 2 && (
          <div className="glass-card p-6 space-y-5 animate-fade-in">
            <h2 className="font-semibold">Supporting Documents</h2>
            <p className="text-sm text-muted-foreground">Upload relevant medical documents (optional but recommended)</p>

            <div
              className="border-2 border-dashed border-border rounded-xl p-8 text-center hover:border-primary/50 transition-colors cursor-pointer"
              onClick={() => document.getElementById('file-upload')?.click()}
            >
              <Upload className="w-8 h-8 text-muted-foreground mx-auto mb-3" />
              <p className="text-sm font-medium">Click to upload or drag & drop</p>
              <p className="text-xs text-muted-foreground mt-1">PDF, PNG, JPG, DOCX (max 50MB each)</p>
              <input
                id="file-upload"
                type="file"
                multiple
                accept=".pdf,.png,.jpg,.jpeg,.docx"
                className="hidden"
                onChange={e => {
                  if (e.target.files) {
                    setSelectedFiles(prev => [...prev, ...Array.from(e.target.files!)])
                  }
                }}
              />
            </div>

            {selectedFiles.length > 0 && (
              <div className="space-y-2">
                {selectedFiles.map((file, i) => (
                  <div key={i} className="flex items-center justify-between p-3 bg-background/50 rounded-lg">
                    <div className="flex items-center gap-3">
                      <div className="w-8 h-8 bg-primary/10 rounded flex items-center justify-center">
                        <Upload className="w-4 h-4 text-primary" />
                      </div>
                      <div>
                        <p className="text-sm font-medium">{file.name}</p>
                        <p className="text-xs text-muted-foreground">{(file.size / 1024).toFixed(1)} KB</p>
                      </div>
                    </div>
                    <button type="button" onClick={() => setSelectedFiles(prev => prev.filter((_, j) => j !== i))}
                      className="text-muted-foreground hover:text-red-400">
                      <X className="w-4 h-4" />
                    </button>
                  </div>
                ))}
              </div>
            )}

            <div className="flex justify-between">
              <button type="button" onClick={() => setStep(1)} className="btn-ghost flex items-center gap-2">
                <ChevronLeft className="w-4 h-4" /> Back
              </button>
              <button
                type="submit"
                disabled={createClaimMutation.isPending}
                className="btn-primary flex items-center gap-2"
              >
                {createClaimMutation.isPending && <Loader2 className="w-4 h-4 animate-spin" />}
                {createClaimMutation.isPending ? 'Creating...' : 'Submit Claim'}
              </button>
            </div>
          </div>
        )}

        {/* Step 3: Success */}
        {step === 3 && createdClaimId && (
          <div className="glass-card p-8 text-center space-y-6 animate-fade-in">
            <div className="w-20 h-20 rounded-full bg-green-500/20 border border-green-500/30 flex items-center justify-center mx-auto">
              <span className="text-4xl">✅</span>
            </div>
            <div>
              <h2 className="text-xl font-bold text-green-400">Claim Submitted Successfully!</h2>
              <p className="text-muted-foreground mt-2">
                Your claim is queued for AI processing. The system will automatically validate, check payer rules, and verify coding compliance.
              </p>
            </div>
            <div className="flex gap-3 justify-center">
              <button
                type="button"
                onClick={() => navigate(`/claims/${createdClaimId}`)}
                className="btn-primary"
              >
                View Claim Details
              </button>
              <button
                type="button"
                onClick={() => navigate('/claims')}
                className="btn-ghost"
              >
                Back to Claims
              </button>
            </div>
          </div>
        )}
      </form>

      <style>{`
        .form-input { @apply w-full px-4 py-2.5 bg-background border border-border rounded-xl text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:border-primary transition-colors; }
        .form-select { @apply w-full px-4 py-2.5 bg-background border border-border rounded-xl text-sm text-foreground focus:outline-none focus:border-primary transition-colors; }
        .form-error { @apply text-xs text-red-400 mt-1; }
        .btn-primary { @apply px-4 py-2 bg-gradient-to-r from-cyan-500 to-blue-600 text-white text-sm font-medium rounded-lg hover:from-cyan-400 hover:to-blue-500 transition-all; }
        .btn-secondary { @apply px-3 py-2.5 bg-muted border border-border rounded-lg text-sm hover:bg-muted/80 transition-colors; }
        .btn-ghost { @apply px-4 py-2 text-muted-foreground text-sm hover:text-foreground transition-colors; }
      `}</style>
    </div>
  )
}
