import { useState } from 'react'
import { ChevronDown, ChevronRight, Copy, Check } from 'lucide-react'

interface JsonViewerProps {
  // TODO: type this
  data: any
  title?: string
}

export function JsonViewer({ data, title }: JsonViewerProps) {
  const [copied, setCopied] = useState(false)
  const [expandAll, setExpandAll] = useState(false)

  const handleCopy = () => {
    navigator.clipboard.writeText(JSON.stringify(data, null, 2))
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }

  const downloadJson = () => {
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `${title || 'data'}.json`
    a.click()
    URL.revokeObjectURL(url)
  }

  return (
    <div className="border border-gray-200 rounded-lg overflow-hidden">
      <div className="bg-gray-50 px-4 py-2 flex items-center justify-between border-b">
        <span className="text-sm font-medium text-gray-700">{title || 'JSON'}</span>
        <div className="flex gap-2">
          <button
            onClick={() => setExpandAll(!expandAll)}
            className="text-xs text-gray-600 hover:text-gray-900"
          >
            {expandAll ? 'כווץ הכל' : 'הרחב הכל'}
          </button>
          <button
            onClick={handleCopy}
            className="text-xs text-gray-600 hover:text-gray-900 flex items-center gap-1"
          >
            {copied ? <Check className="w-3 h-3" /> : <Copy className="w-3 h-3" />}
            {copied ? 'הועתק' : 'העתק'}
          </button>
          <button
            onClick={downloadJson}
            className="text-xs text-blue-600 hover:text-blue-800"
          >
            הורדה
          </button>
        </div>
      </div>
      <div className="p-4 bg-white overflow-auto max-h-96">
        <JsonNode data={data} path="" defaultExpanded={expandAll} expandAll={expandAll} />
      </div>
    </div>
  )
}

interface JsonNodeProps {
  // TODO: type this
  data: any
  path: string
  defaultExpanded?: boolean
  expandAll?: boolean
}

function JsonNode({ data, path, defaultExpanded = false, expandAll = false }: JsonNodeProps) {
  const [expanded, setExpanded] = useState(defaultExpanded)

  // Update expanded state when expandAll changes
  if (expandAll !== undefined && expanded !== expandAll) {
    setExpanded(expandAll)
  }

  if (data === null) {
    return <span className="text-gray-500">null</span>
  }

  if (data === undefined) {
    return <span className="text-gray-500">undefined</span>
  }

  if (typeof data === 'boolean') {
    return <span className="text-purple-600">{data.toString()}</span>
  }

  if (typeof data === 'number') {
    return <span className="text-blue-600">{data}</span>
  }

  if (typeof data === 'string') {
    return <span className="text-green-600">"{data}"</span>
  }

  if (Array.isArray(data)) {
    if (data.length === 0) {
      return <span className="text-gray-500">[]</span>
    }

    return (
      <div className="inline-block">
        <button
          onClick={() => setExpanded(!expanded)}
          className="inline-flex items-center gap-1 text-gray-700 hover:text-gray-900"
        >
          {expanded ? <ChevronDown className="w-3 h-3" /> : <ChevronRight className="w-3 h-3" />}
          <span className="text-gray-500">Array({data.length})</span>
        </button>
        {expanded && (
          <div className="ms-4 border-s border-gray-200 ps-2 mt-1">
            {data.map((item, index) => (
              <div key={index} className="py-1">
                <span className="text-gray-500">{index}: </span>
                <JsonNode data={item} path={`${path}[${index}]`} defaultExpanded={expandAll} expandAll={expandAll} />
              </div>
            ))}
          </div>
        )}
      </div>
    )
  }

  if (typeof data === 'object') {
    const keys = Object.keys(data)
    if (keys.length === 0) {
      return <span className="text-gray-500">{'{}'}</span>
    }

    return (
      <div className="inline-block">
        <button
          onClick={() => setExpanded(!expanded)}
          className="inline-flex items-center gap-1 text-gray-700 hover:text-gray-900"
        >
          {expanded ? <ChevronDown className="w-3 h-3" /> : <ChevronRight className="w-3 h-3" />}
          <span className="text-gray-500">Object({keys.length})</span>
        </button>
        {expanded && (
          <div className="ms-4 border-s border-gray-200 ps-2 mt-1">
            {keys.map((key) => (
              <div key={key} className="py-1">
                <span className="text-orange-600">{key}: </span>
                <JsonNode data={data[key]} path={`${path}.${key}`} defaultExpanded={expandAll} expandAll={expandAll} />
              </div>
            ))}
          </div>
        )}
      </div>
    )
  }

  return <span className="text-gray-500">{String(data)}</span>
}
