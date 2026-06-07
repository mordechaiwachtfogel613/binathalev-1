import { useState, useEffect } from 'react'
import { X, Plus, Trash2, Save, ArrowUp, ArrowDown } from 'lucide-react'
import { useErrorHandler } from '@/hooks/useErrorHandler'
import { useToast } from '@/contexts/ToastContext'
import { 
  usePromptChain, 
  useUpdateAllPromptSteps,
  usePublishPromptChain
} from './useProducts'
import { PromptStep, CreatePromptStepRequest } from '@/api/admin/products'

interface PromptChainEditorProps {
  productId: string
  chainId: string
  isOpen: boolean
  onClose: () => void
}

export function PromptChainEditor({ productId, chainId, isOpen, onClose }: PromptChainEditorProps) {
  const { data: chain, isLoading } = usePromptChain(productId, chainId)
  const { handleError } = useErrorHandler()
  const toast = useToast()
  const [steps, setSteps] = useState<(PromptStep | CreatePromptStepRequest)[]>([])
  const [editMode, setEditMode] = useState(false)
  
  const updateAllStepsMutation = useUpdateAllPromptSteps()
  const publishMutation = usePublishPromptChain()

  // Initialize steps from chain data
  useEffect(() => {
    if (chain?.steps) {
      setSteps(chain.steps)
      setEditMode(false)
    }
  }, [chain])

  if (!isOpen) return null

  const handleAddStep = () => {
    const newStepNo = steps.length > 0 ? Math.max(...steps.map(s => s.step_no)) + 1 : 1
    setSteps([...steps, {
      step_no: newStepNo,
      role: 'user',
      title: '',
      template_text: ''
    }])
    setEditMode(true)
  }

  const handleUpdateStep = (index: number, field: keyof PromptStep, value: any) => {
    const newSteps = [...steps]
    newSteps[index] = { ...newSteps[index], [field]: value }
    setSteps(newSteps)
  }

  const handleMoveStep = (index: number, direction: 'up' | 'down') => {
    if (direction === 'up' && index === 0) return
    if (direction === 'down' && index === steps.length - 1) return

    const newSteps = [...steps]
    const targetIndex = direction === 'up' ? index - 1 : index + 1
    
    // Swap
    ;[newSteps[index], newSteps[targetIndex]] = [newSteps[targetIndex], newSteps[index]]
    
    // Update step_no
    newSteps.forEach((step, i) => {
      step.step_no = i + 1
    })
    
    setSteps(newSteps)
    setEditMode(true)
  }

  const handleDeleteStep = (index: number) => {
    const newSteps = steps.filter((_, i) => i !== index)
    // Renumber
    newSteps.forEach((step, i) => {
      step.step_no = i + 1
    })
    setSteps(newSteps)
    setEditMode(true)
  }

  const handleSaveAll = async () => {
    try {
      await updateAllStepsMutation.mutateAsync({
        productId,
        chainId,
        data: {
          steps: steps.map(s => ({
            step_no: s.step_no,
            role: s.role as 'system' | 'user' | 'developer',
            title: ('title' in s ? s.title : undefined) || undefined,
            template_text: s.template_text
          }))
        }
      })
      setEditMode(false)
    } catch (error) {
      handleError(error)
    }
  }

  const handlePublish = async () => {
    if (!confirm('האם לפרסם גרסה זו? לאחר הפרסום לא ניתן לערוך או למחוק אותה.')) return
    
    try {
      await publishMutation.mutateAsync({ productId, chainId })
      toast.success('השרשרת פורסמה בהצלחה!')
    } catch (error) {
      handleError(error)
    }
  }

  if (isLoading || !chain) {
    return (
      <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
        <div className="bg-white rounded-lg p-8">
          <div className="text-center">טוען...</div>
        </div>
      </div>
    )
  }

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-lg w-full max-w-5xl max-h-[90vh] flex flex-col">
        {/* Header */}
        <div className="sticky top-0 bg-white border-b p-6 flex items-center justify-between">
          <div>
            <h2 className="text-xl font-bold text-gray-900">
              {chain.purpose === 'generation' ? 'יצירה' : 'ולידציה'} - גרסה {chain.version_no}
            </h2>
            <div className="text-sm text-gray-500 mt-1">
              {chain.published_at ? (
                <span className="text-green-600">פורסם ב-{new Date(chain.published_at).toLocaleDateString('he-IL')}</span>
              ) : (
                <span className="text-yellow-600">טיוטה</span>
              )}
            </div>
          </div>
          <div className="flex items-center gap-2">
            {!chain.published_at && (
              <>
                {editMode && (
                  <button
                    onClick={handleSaveAll}
                    disabled={updateAllStepsMutation.isPending}
                    className="px-4 py-2 bg-green-600 text-white rounded hover:bg-green-700 disabled:opacity-50 flex items-center gap-2"
                  >
                    <Save className="w-4 h-4" />
                    שמור שינויים
                  </button>
                )}
                <button
                  onClick={handlePublish}
                  disabled={publishMutation.isPending || editMode}
                  className="px-4 py-2 bg-indigo-600 text-white rounded hover:bg-indigo-700 disabled:opacity-50"
                  title={editMode ? 'שמור שינויים קודם' : ''}
                >
                  פרסם גרסה
                </button>
              </>
            )}
            <button onClick={onClose} className="p-1 hover:bg-gray-100 rounded">
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto p-6">
          <div className="space-y-4">
            {/* Steps */}
            {steps.map((step, index) => (
              <div key={index} className="border rounded-lg p-4 bg-gray-50">
                <div className="flex items-start justify-between mb-3">
                  <div className="flex items-center gap-2">
                    <span className="font-medium text-gray-700">צעד {step.step_no}</span>
                    <select
                      value={step.role}
                      onChange={(e) => handleUpdateStep(index, 'role', e.target.value)}
                      disabled={!!chain.published_at}
                      className="px-2 py-1 border rounded text-sm disabled:bg-gray-100"
                    >
                      <option value="system">מערכת</option>
                      <option value="user">משתמש</option>
                      <option value="developer">מפתח</option>
                    </select>
                  </div>
                  {!chain.published_at && (
                    <div className="flex gap-1">
                      <button
                        onClick={() => handleMoveStep(index, 'up')}
                        disabled={index === 0}
                        className="p-1 hover:bg-gray-200 rounded disabled:opacity-30"
                        title="הזז למעלה"
                      >
                        <ArrowUp className="w-4 h-4" />
                      </button>
                      <button
                        onClick={() => handleMoveStep(index, 'down')}
                        disabled={index === steps.length - 1}
                        className="p-1 hover:bg-gray-200 rounded disabled:opacity-30"
                        title="הזז למטה"
                      >
                        <ArrowDown className="w-4 h-4" />
                      </button>
                      <button
                        onClick={() => handleDeleteStep(index)}
                        className="p-1 hover:bg-red-100 text-red-600 rounded"
                        title="מחק צעד"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  )}
                </div>
                <input
                  type="text"
                  value={('title' in step ? step.title : '') || ''}
                  onChange={(e) => { handleUpdateStep(index, 'title' as keyof PromptStep, e.target.value); setEditMode(true) }}
                  disabled={!!chain.published_at}
                  className="w-full px-3 py-2 border rounded-lg text-sm mb-2 disabled:bg-gray-100"
                  placeholder="כותרת לתצוגה בלבד (לא נשלח ל-LLM)..."
                  dir="rtl"
                />
                <textarea
                  value={step.template_text}
                  onChange={(e) => handleUpdateStep(index, 'template_text', e.target.value)}
                  disabled={!!chain.published_at}
                  rows={6}
                  className="w-full px-3 py-2 border rounded-lg font-mono text-sm disabled:bg-gray-100"
                  placeholder="תוכן הפרומפט..."
                  dir="ltr"
                />
              </div>
            ))}

            {/* Add Step Button */}
            {!chain.published_at && (
              <button
                onClick={handleAddStep}
                className="w-full py-3 border-2 border-dashed border-gray-300 rounded-lg hover:border-indigo-500 hover:bg-indigo-50 text-gray-600 hover:text-indigo-600 flex items-center justify-center gap-2"
              >
                <Plus className="w-5 h-5" />
                הוסף צעד
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}
