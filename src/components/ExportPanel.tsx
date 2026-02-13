import { useState } from 'react';
import { Download, FileJson, FileCode, Copy, Check } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { exportToJSON, exportToMDJ } from '@/lib/diagramGenerators';
import type { UMLActor, UMLUseCase, UMLClass, UMLRelationship, UMLClassRelationship } from '@/types/uml.types';
import { toast } from 'sonner';

interface ExportPanelProps {
  actors: UMLActor[];
  useCases: UMLUseCase[];
  classes: UMLClass[];
  relationships: UMLRelationship[];
  classRelationships: UMLClassRelationship[];
  useCaseDiagramCode: string;
  classDiagramCode: string;
  sequenceDiagramCode: string;
}

export function ExportPanel({
  actors,
  useCases,
  classes,
  relationships,
  classRelationships,
  useCaseDiagramCode,
  classDiagramCode,
  sequenceDiagramCode,
}: ExportPanelProps) {
  const [copied, setCopied] = useState<string | null>(null);

  const handleCopy = (text: string, label: string) => {
    navigator.clipboard.writeText(text);
    setCopied(label);
    toast.success(`${label} has been copied to your clipboard.`);
    setTimeout(() => setCopied(null), 2000);
  };

  const handleDownload = (content: string, filename: string, type: string) => {
    const blob = new Blob([content], { type });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);

    toast.success(`${filename} is being downloaded.`);
  };

  const jsonExport = exportToJSON(actors, useCases, classes, relationships, classRelationships);
  const mdjExport = exportToMDJ(actors, useCases, classes, relationships, classRelationships);

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Download className="w-5 h-5" />
          Export Diagrams
        </CardTitle>
      </CardHeader>
      <CardContent>
        <Tabs defaultValue="mermaid" className="w-full">
          <TabsList className="grid w-full grid-cols-4">
            <TabsTrigger value="mermaid">Mermaid</TabsTrigger>
            <TabsTrigger value="json">JSON</TabsTrigger>
            <TabsTrigger value="mdj">StarUML (.mdj)</TabsTrigger>
            <TabsTrigger value="combined">Combined</TabsTrigger>
          </TabsList>

          <TabsContent value="mermaid" className="space-y-4">
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <label className="text-sm font-medium">Use Case Diagram</label>
                <div className="flex gap-2">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => handleCopy(useCaseDiagramCode, 'Use Case Diagram')}
                  >
                    {copied === 'Use Case Diagram' ? (
                      <Check className="w-4 h-4" />
                    ) : (
                      <Copy className="w-4 h-4" />
                    )}
                  </Button>
                </div>
              </div>
              <pre className="bg-gray-100 p-3 rounded text-xs overflow-auto max-h-32">
                {useCaseDiagramCode}
              </pre>
            </div>

            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <label className="text-sm font-medium">Class Diagram</label>
                <div className="flex gap-2">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => handleCopy(classDiagramCode, 'Class Diagram')}
                  >
                    {copied === 'Class Diagram' ? (
                      <Check className="w-4 h-4" />
                    ) : (
                      <Copy className="w-4 h-4" />
                    )}
                  </Button>
                </div>
              </div>
              <pre className="bg-gray-100 p-3 rounded text-xs overflow-auto max-h-32">
                {classDiagramCode}
              </pre>
            </div>

            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <label className="text-sm font-medium">Sequence Diagram</label>
                <div className="flex gap-2">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => handleCopy(sequenceDiagramCode, 'Sequence Diagram')}
                  >
                    {copied === 'Sequence Diagram' ? (
                      <Check className="w-4 h-4" />
                    ) : (
                      <Copy className="w-4 h-4" />
                    )}
                  </Button>
                </div>
              </div>
              <pre className="bg-gray-100 p-3 rounded text-xs overflow-auto max-h-32">
                {sequenceDiagramCode}
              </pre>
            </div>
          </TabsContent>

          <TabsContent value="json" className="space-y-4">
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <label className="text-sm font-medium">JSON Export</label>
                <div className="flex gap-2">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => handleCopy(jsonExport, 'JSON Export')}
                  >
                    {copied === 'JSON Export' ? (
                      <Check className="w-4 h-4" />
                    ) : (
                      <Copy className="w-4 h-4" />
                    )}
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => handleDownload(jsonExport, 'uml-model.json', 'application/json')}
                  >
                    <FileJson className="w-4 h-4 mr-1" />
                    Download
                  </Button>
                </div>
              </div>
              <pre className="bg-gray-100 p-3 rounded text-xs overflow-auto max-h-64">
                {jsonExport}
              </pre>
            </div>
          </TabsContent>

          <TabsContent value="mdj" className="space-y-4">
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <label className="text-sm font-medium">StarUML Project (.mdj)</label>
                <div className="flex gap-2">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => handleCopy(mdjExport, 'MDJ Export')}
                  >
                    {copied === 'MDJ Export' ? (
                      <Check className="w-4 h-4" />
                    ) : (
                      <Copy className="w-4 h-4" />
                    )}
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => handleDownload(mdjExport, 'uml-project.mdj', 'application/json')}
                  >
                    <FileCode className="w-4 h-4 mr-1" />
                    Download
                  </Button>
                </div>
              </div>
              <p className="text-sm text-gray-500">
                This file can be opened directly in StarUML for further editing.
              </p>
              <pre className="bg-gray-100 p-3 rounded text-xs overflow-auto max-h-64">
                {mdjExport.substring(0, 500)}...
              </pre>
            </div>
          </TabsContent>

          <TabsContent value="combined" className="space-y-4">
            <div className="space-y-2">
              <label className="text-sm font-medium">Download All Diagrams</label>
              <div className="grid grid-cols-2 gap-2">
                <Button
                  variant="outline"
                  onClick={() => {
                    const combined = `## Use Case Diagram\n\n\`\`\`mermaid\n${useCaseDiagramCode}\n\`\`\`\n\n## Class Diagram\n\n\`\`\`mermaid\n${classDiagramCode}\n\`\`\`\n\n## Sequence Diagram\n\n\`\`\`mermaid\n${sequenceDiagramCode}\n\`\`\`\n`;
                    handleDownload(combined, 'uml-diagrams.md', 'text/markdown');
                  }}
                >
                  <FileCode className="w-4 h-4 mr-2" />
                  Markdown
                </Button>
                <Button
                  variant="outline"
                  onClick={() => handleDownload(jsonExport, 'uml-model.json', 'application/json')}
                >
                  <FileJson className="w-4 h-4 mr-2" />
                  JSON
                </Button>
              </div>
            </div>
          </TabsContent>
        </Tabs>
      </CardContent>
    </Card>
  );
}
