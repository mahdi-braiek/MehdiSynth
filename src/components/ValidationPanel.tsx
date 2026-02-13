import { AlertCircle, AlertTriangle, CheckCircle, Lightbulb } from 'lucide-react';
import type { ValidationResult, ValidationError } from '@/types/uml.types';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Badge } from '@/components/ui/badge';
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from '@/components/ui/collapsible';
import { Button } from '@/components/ui/button';
import { ChevronDown, ChevronUp } from 'lucide-react';
import { useState } from 'react';

interface ValidationPanelProps {
  result: ValidationResult | null;
}

export function ValidationPanel({ result }: ValidationPanelProps) {
  const [isOpen, setIsOpen] = useState(true);

  if (!result) {
    return (
      <div className="p-4 text-gray-400 text-center">
        <p>Generate diagrams to see validation results</p>
      </div>
    );
  }

  const { isValid, errors, warnings } = result;

  return (
    <div className="border rounded-lg bg-white">
      <Collapsible open={isOpen} onOpenChange={setIsOpen}>
        <CollapsibleTrigger asChild>
          <Button
            variant="ghost"
            className="w-full flex items-center justify-between p-4 hover:bg-gray-50"
          >
            <div className="flex items-center gap-2">
              <span className="font-semibold">Validation Results</span>
              {isValid ? (
                <Badge variant="default" className="bg-green-500">
                  <CheckCircle className="w-3 h-3 mr-1" />
                  Valid
                </Badge>
              ) : (
                <Badge variant="destructive">
                  <AlertCircle className="w-3 h-3 mr-1" />
                  {errors.length} Error{errors.length !== 1 ? 's' : ''}
                </Badge>
              )}
              {warnings.length > 0 && (
                <Badge variant="secondary" className="bg-yellow-100 text-yellow-800">
                  <AlertTriangle className="w-3 h-3 mr-1" />
                  {warnings.length} Warning{warnings.length !== 1 ? 's' : ''}
                </Badge>
              )}
            </div>
            {isOpen ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
          </Button>
        </CollapsibleTrigger>
        
        <CollapsibleContent>
          <ScrollArea className="max-h-80">
            <div className="p-4 space-y-3">
              {errors.length === 0 && warnings.length === 0 && (
                <Alert className="bg-green-50 border-green-200">
                  <CheckCircle className="h-4 w-4 text-green-600" />
                  <AlertTitle className="text-green-800">All checks passed!</AlertTitle>
                  <AlertDescription className="text-green-700">
                    Your UML model looks good. No errors or warnings found.
                  </AlertDescription>
                </Alert>
              )}

              {errors.map((error, index) => (
                <ValidationErrorItem key={`error-${index}`} error={error} type="error" />
              ))}

              {warnings.map((warning, index) => (
                <ValidationErrorItem key={`warning-${index}`} error={warning} type="warning" />
              ))}
            </div>
          </ScrollArea>
        </CollapsibleContent>
      </Collapsible>
    </div>
  );
}

interface ValidationErrorItemProps {
  error: ValidationError;
  type: 'error' | 'warning';
}

function ValidationErrorItem({ error, type }: ValidationErrorItemProps) {
  const isError = type === 'error';
  
  return (
    <Alert variant={isError ? 'destructive' : 'default'} className={!isError ? 'bg-yellow-50 border-yellow-200' : ''}>
      <div className="flex items-start gap-2">
        {isError ? (
          <AlertCircle className="h-4 w-4 mt-0.5" />
        ) : (
          <AlertTriangle className="h-4 w-4 mt-0.5 text-yellow-600" />
        )}
        <div className="flex-1">
          <AlertTitle className={!isError ? 'text-yellow-800' : ''}>
            {error.category.charAt(0).toUpperCase() + error.category.slice(1)} Issue
          </AlertTitle>
          <AlertDescription className={!isError ? 'text-yellow-700' : ''}>
            <p className="font-medium">{error.message}</p>
            {error.suggestion && (
              <div className="mt-2 flex items-start gap-1.5 text-sm opacity-90">
                <Lightbulb className="w-4 h-4 mt-0.5 flex-shrink-0" />
                <span>{error.suggestion}</span>
              </div>
            )}
          </AlertDescription>
        </div>
      </div>
    </Alert>
  );
}
