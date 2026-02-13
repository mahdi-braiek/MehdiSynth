import { useEffect, useRef, useState } from 'react';
import mermaid from 'mermaid';
import { Loader2, AlertCircle } from 'lucide-react';
import { Alert, AlertDescription } from '@/components/ui/alert';

interface DiagramDisplayProps {
  diagramCode: string;
  diagramType: 'usecase' | 'class' | 'sequence';
}

export function DiagramDisplay({ diagramCode, diagramType: _diagramType }: DiagramDisplayProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [svgContent, setSvgContent] = useState<string>('');

  useEffect(() => {
    mermaid.initialize({
      startOnLoad: false,
      theme: 'default',
      securityLevel: 'loose',
    });
  }, []);

  useEffect(() => {
    if (!diagramCode) {
      setIsLoading(false);
      return;
    }

    const renderDiagram = async () => {
      setIsLoading(true);
      setError(null);

      try {
        // Validate the diagram code
        const isValid = await mermaid.parse(diagramCode).catch(() => false);
        
        if (!isValid) {
          setError('Invalid diagram syntax. Please check your input.');
          setIsLoading(false);
          return;
        }

        // Generate unique ID for this render
        const id = `mermaid-${Date.now()}`;
        
        // Render the diagram
        const { svg } = await mermaid.render(id, diagramCode);
        setSvgContent(svg);
        setIsLoading(false);
      } catch (err) {
        console.error('Mermaid render error:', err);
        setError('Failed to render diagram. Please try again.');
        setIsLoading(false);
      }
    };

    renderDiagram();
  }, [diagramCode]);

  if (!diagramCode) {
    return (
      <div className="flex items-center justify-center h-96 bg-gray-50 rounded-lg border-2 border-dashed border-gray-200">
        <p className="text-gray-400">Enter requirements to generate diagram</p>
      </div>
    );
  }

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-96 bg-gray-50 rounded-lg">
        <Loader2 className="w-8 h-8 animate-spin text-blue-500" />
        <span className="ml-2 text-gray-600">Generating diagram...</span>
      </div>
    );
  }

  if (error) {
    return (
      <Alert variant="destructive" className="m-4">
        <AlertCircle className="h-4 w-4" />
        <AlertDescription>{error}</AlertDescription>
      </Alert>
    );
  }

  return (
    <div 
      ref={containerRef}
      className="bg-white rounded-lg border border-gray-200 p-4 overflow-auto"
      style={{ minHeight: '400px' }}
    >
      <div 
        className="mermaid-diagram"
        dangerouslySetInnerHTML={{ __html: svgContent }}
      />
    </div>
  );
}
