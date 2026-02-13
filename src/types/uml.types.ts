// UML Element Types
export interface UMLActor {
  id: string;
  name: string;
  description?: string;
}

export interface UMLUseCase {
  id: string;
  name: string;
  description?: string;
  actorIds: string[];
}

export interface UMLRelationship {
  id: string;
  sourceId: string;
  targetId: string;
  type: 'association' | 'include' | 'extend' | 'generalization' | 'dependency';
  label?: string;
}

export interface UMLClass {
  id: string;
  name: string;
  attributes: UMLAttribute[];
  methods: UMLMethod[];
  isAbstract?: boolean;
  parentClass?: string;
}

export interface UMLAttribute {
  id: string;
  name: string;
  type: string;
  visibility: 'public' | 'private' | 'protected';
  isStatic?: boolean;
}

export interface UMLMethod {
  id: string;
  name: string;
  returnType: string;
  visibility: 'public' | 'private' | 'protected';
  parameters: UMLParameter[];
  isStatic?: boolean;
  isAbstract?: boolean;
}

export interface UMLParameter {
  name: string;
  type: string;
}

export interface UMLClassRelationship {
  id: string;
  sourceId: string;
  targetId: string;
  type: 'inheritance' | 'association' | 'aggregation' | 'composition' | 'dependency';
  sourceMultiplicity?: string;
  targetMultiplicity?: string;
  label?: string;
}

export interface UMLLifeline {
  id: string;
  name: string;
  type: 'actor' | 'object' | 'class';
  className?: string;
}

export interface UMLMessage {
  id: string;
  sequenceNumber: number;
  sourceId: string;
  targetId: string;
  name: string;
  type: 'sync' | 'async' | 'return' | 'create' | 'destroy';
}

// Complete UML Model
export interface UMLModel {
  actors: UMLActor[];
  useCases: UMLUseCase[];
  useCaseRelationships: UMLRelationship[];
  classes: UMLClass[];
  classRelationships: UMLClassRelationship[];
  lifelines: UMLLifeline[];
  messages: UMLMessage[];
}

// Parsed Elements from NLP
export interface ParsedElements {
  actors: string[];
  actions: string[];
  entities: string[];
  relationships: Array<{
    source: string;
    target: string;
    type: string;
    action?: string;
  }>;
}

// Validation Types
export interface ValidationError {
  type: 'error' | 'warning';
  category: 'actor' | 'usecase' | 'class' | 'relationship' | 'sequence';
  message: string;
  elementId?: string;
  suggestion?: string;
}

export interface ValidationResult {
  isValid: boolean;
  errors: ValidationError[];
  warnings: ValidationError[];
}

// Diagram Types
export type DiagramType = 'usecase' | 'class' | 'sequence' | 'all';

// Export Formats
export type ExportFormat = 'json' | 'mdj' | 'png';
