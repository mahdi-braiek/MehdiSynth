import type { 
  UMLActor, 
  UMLUseCase, 
  UMLClass, 
  UMLRelationship, 
  UMLClassRelationship,
  ValidationResult, 
  ValidationError 
} from '@/types/uml.types';

export class UMLValidator {
  private actors: UMLActor[];
  private useCases: UMLUseCase[];
  private classes: UMLClass[];
  private relationships: UMLRelationship[];
  private classRelationships: UMLClassRelationship[];

  constructor(
    actors: UMLActor[],
    useCases: UMLUseCase[],
    classes: UMLClass[],
    relationships: UMLRelationship[],
    classRelationships: UMLClassRelationship[]
  ) {
    this.actors = actors;
    this.useCases = useCases;
    this.classes = classes;
    this.relationships = relationships;
    this.classRelationships = classRelationships;
  }

  validate(): ValidationResult {
    const errors: ValidationError[] = [];
    const warnings: ValidationError[] = [];

    // Validate actors
    const actorValidation = this.validateActors();
    errors.push(...actorValidation.errors);
    warnings.push(...actorValidation.warnings);

    // Validate use cases
    const useCaseValidation = this.validateUseCases();
    errors.push(...useCaseValidation.errors);
    warnings.push(...useCaseValidation.warnings);

    // Validate classes
    const classValidation = this.validateClasses();
    errors.push(...classValidation.errors);
    warnings.push(...classValidation.warnings);

    // Validate relationships
    const relationshipValidation = this.validateRelationships();
    errors.push(...relationshipValidation.errors);
    warnings.push(...relationshipValidation.warnings);

    // Validate class relationships
    const classRelationshipValidation = this.validateClassRelationships();
    errors.push(...classRelationshipValidation.errors);
    warnings.push(...classRelationshipValidation.warnings);

    return {
      isValid: errors.length === 0,
      errors,
      warnings,
    };
  }

  private validateActors(): { errors: ValidationError[]; warnings: ValidationError[] } {
    const errors: ValidationError[] = [];
    const warnings: ValidationError[] = [];

    // Check for missing actors
    if (this.actors.length === 0) {
      errors.push({
        type: 'error',
        category: 'actor',
        message: 'No actors defined in the model',
        suggestion: 'Define at least one actor who interacts with the system',
      });
    }

    // Check for duplicate actor names
    const actorNames = new Map<string, string[]>();
    this.actors.forEach(actor => {
      const normalizedName = actor.name.toLowerCase().trim();
      if (!actorNames.has(normalizedName)) {
        actorNames.set(normalizedName, []);
      }
      actorNames.get(normalizedName)!.push(actor.id);
    });

    actorNames.forEach((ids, name) => {
      if (ids.length > 1) {
        warnings.push({
          type: 'warning',
          category: 'actor',
          message: `Duplicate actor name: "${name}"`,
          suggestion: 'Consider merging duplicate actors or using more specific names',
        });
      }
    });

    // Check for actors with generic names
    const genericNames = ['user', 'system', 'admin', 'manager'];
    this.actors.forEach(actor => {
      if (genericNames.includes(actor.name.toLowerCase())) {
        warnings.push({
          type: 'warning',
          category: 'actor',
          message: `Actor "${actor.name}" has a generic name`,
          elementId: actor.id,
          suggestion: 'Consider using more descriptive names (e.g., "RegisteredUser", "SystemAdministrator")',
        });
      }
    });

    // Check for actors not connected to any use case
    this.actors.forEach(actor => {
      const isConnected = this.useCases.some(uc => uc.actorIds.includes(actor.id)) ||
        this.relationships.some(rel => rel.sourceId === actor.id);
      
      if (!isConnected && this.useCases.length > 0) {
        warnings.push({
          type: 'warning',
          category: 'actor',
          message: `Actor "${actor.name}" is not connected to any use case`,
          elementId: actor.id,
          suggestion: 'Connect the actor to relevant use cases or remove if unnecessary',
        });
      }
    });

    return { errors, warnings };
  }

  private validateUseCases(): { errors: ValidationError[]; warnings: ValidationError[] } {
    const errors: ValidationError[] = [];
    const warnings: ValidationError[] = [];

    // Check for missing use cases
    if (this.useCases.length === 0) {
      errors.push({
        type: 'error',
        category: 'usecase',
        message: 'No use cases defined in the model',
        suggestion: 'Define use cases that describe system functionality',
      });
    }

    // Check for duplicate use case names
    const useCaseNames = new Map<string, string[]>();
    this.useCases.forEach(useCase => {
      const normalizedName = useCase.name.toLowerCase().trim();
      if (!useCaseNames.has(normalizedName)) {
        useCaseNames.set(normalizedName, []);
      }
      useCaseNames.get(normalizedName)!.push(useCase.id);
    });

    useCaseNames.forEach((ids, name) => {
      if (ids.length > 1) {
        warnings.push({
          type: 'warning',
          category: 'usecase',
          message: `Duplicate use case name: "${name}"`,
          suggestion: 'Merge duplicate use cases or use more specific names',
        });
      }
    });

    // Check for use cases without actors
    this.useCases.forEach(useCase => {
      if (useCase.actorIds.length === 0) {
        warnings.push({
          type: 'warning',
          category: 'usecase',
          message: `Use case "${useCase.name}" has no associated actors`,
          elementId: useCase.id,
          suggestion: 'Assign at least one actor to this use case',
        });
      }
    });

    // Check for CRUD use cases that might be combined
    const crudPatterns = ['create', 'read', 'update', 'delete', 'view', 'list'];
    const crudUseCases = this.useCases.filter(uc => 
      crudPatterns.some(pattern => uc.name.toLowerCase().startsWith(pattern))
    );
    
    if (crudUseCases.length >= 3) {
      const entityNames = new Set<string>();
      crudUseCases.forEach(uc => {
        const words = uc.name.split(' ');
        if (words.length > 1) {
          entityNames.add(words.slice(1).join(' '));
        }
      });

      if (entityNames.size === 1) {
        warnings.push({
          type: 'warning',
          category: 'usecase',
          message: 'Multiple CRUD operations detected for the same entity',
          suggestion: 'Consider combining related CRUD operations into a single "Manage Entity" use case',
        });
      }
    }

    // Check for use case names that don't follow verb-noun pattern
    this.useCases.forEach(useCase => {
      const words = useCase.name.split(' ');
      const firstWord = words[0].toLowerCase();
      const verbPatterns = /(create|read|update|delete|view|manage|process|handle|generate|send|receive|validate|authenticate|authorize|search|filter|sort|export|import|login|logout|register|subscribe|unsubscribe|pay|checkout|book|schedule|notify|report|analyze|monitor|configure)/;
      
      if (!verbPatterns.test(firstWord)) {
        warnings.push({
          type: 'warning',
          category: 'usecase',
          message: `Use case "${useCase.name}" may not follow the verb-noun naming convention`,
          elementId: useCase.id,
          suggestion: 'Use case names should start with a verb (e.g., "Create Order", "Process Payment")',
        });
      }
    });

    return { errors, warnings };
  }

  private validateClasses(): { errors: ValidationError[]; warnings: ValidationError[] } {
    const errors: ValidationError[] = [];
    const warnings: ValidationError[] = [];

    // Check for classes without attributes
    this.classes.forEach(cls => {
      if (cls.attributes.length === 0) {
        warnings.push({
          type: 'warning',
          category: 'class',
          message: `Class "${cls.name}" has no attributes`,
          elementId: cls.id,
          suggestion: 'Add relevant attributes to represent the class state',
        });
      }
    });

    // Check for classes without methods
    this.classes.forEach(cls => {
      if (cls.methods.length === 0) {
        warnings.push({
          type: 'warning',
          category: 'class',
          message: `Class "${cls.name}" has no methods`,
          elementId: cls.id,
          suggestion: 'Add methods to define the class behavior',
        });
      }
    });

    // Check for duplicate class names
    const classNames = new Map<string, string[]>();
    this.classes.forEach(cls => {
      const normalizedName = cls.name.toLowerCase().trim();
      if (!classNames.has(normalizedName)) {
        classNames.set(normalizedName, []);
      }
      classNames.get(normalizedName)!.push(cls.id);
    });

    classNames.forEach((ids, name) => {
      if (ids.length > 1) {
        errors.push({
          type: 'error',
          category: 'class',
          message: `Duplicate class name: "${name}"`,
          suggestion: 'Class names must be unique within the model',
        });
      }
    });

    // Check for naming conventions
    this.classes.forEach(cls => {
      // Class names should start with uppercase
      if (cls.name[0] !== cls.name[0].toUpperCase()) {
        warnings.push({
          type: 'warning',
          category: 'class',
          message: `Class "${cls.name}" should start with an uppercase letter`,
          elementId: cls.id,
          suggestion: 'Follow PascalCase naming convention for class names',
        });
      }

      // Check attribute naming (should start with lowercase)
      cls.attributes.forEach(attr => {
        if (attr.name[0] !== attr.name[0].toLowerCase()) {
          warnings.push({
            type: 'warning',
            category: 'class',
            message: `Attribute "${attr.name}" in class "${cls.name}" should start with lowercase`,
            elementId: cls.id,
            suggestion: 'Follow camelCase naming convention for attributes',
          });
        }
      });
    });

    return { errors, warnings };
  }

  private validateRelationships(): { errors: ValidationError[]; warnings: ValidationError[] } {
    const errors: ValidationError[] = [];
    const warnings: ValidationError[] = [];

    // Check for relationships pointing to non-existent elements
    this.relationships.forEach(rel => {
      const sourceExists = this.actors.some(a => a.id === rel.sourceId) || 
                          this.useCases.some(uc => uc.id === rel.sourceId);
      const targetExists = this.actors.some(a => a.id === rel.targetId) || 
                          this.useCases.some(uc => uc.id === rel.targetId);

      if (!sourceExists) {
        errors.push({
          type: 'error',
          category: 'relationship',
          message: `Relationship source "${rel.sourceId}" does not exist`,
          elementId: rel.id,
          suggestion: 'Remove or fix the relationship',
        });
      }

      if (!targetExists) {
        errors.push({
          type: 'error',
          category: 'relationship',
          message: `Relationship target "${rel.targetId}" does not exist`,
          elementId: rel.id,
          suggestion: 'Remove or fix the relationship',
        });
      }
    });

    // Check for duplicate relationships
    const relationshipPairs = new Map<string, number>();
    this.relationships.forEach(rel => {
      const pair = `${rel.sourceId}-${rel.targetId}`;
      relationshipPairs.set(pair, (relationshipPairs.get(pair) || 0) + 1);
    });

    relationshipPairs.forEach((count) => {
      if (count > 1) {
        warnings.push({
          type: 'warning',
          category: 'relationship',
          message: `Duplicate relationship between elements`,
          suggestion: 'Consider removing duplicate relationships',
        });
      }
    });

    return { errors, warnings };
  }

  private validateClassRelationships(): { errors: ValidationError[]; warnings: ValidationError[] } {
    const errors: ValidationError[] = [];
    const warnings: ValidationError[] = [];

    // Check for inheritance cycles
    const inheritanceGraph = new Map<string, string[]>();
    this.classRelationships
      .filter(rel => rel.type === 'inheritance')
      .forEach(rel => {
        if (!inheritanceGraph.has(rel.sourceId)) {
          inheritanceGraph.set(rel.sourceId, []);
        }
        inheritanceGraph.get(rel.sourceId)!.push(rel.targetId);
      });

    const visited = new Set<string>();
    const recursionStack = new Set<string>();

    const hasCycle = (node: string): boolean => {
      visited.add(node);
      recursionStack.add(node);

      const neighbors = inheritanceGraph.get(node) || [];
      for (const neighbor of neighbors) {
        if (!visited.has(neighbor)) {
          if (hasCycle(neighbor)) return true;
        } else if (recursionStack.has(neighbor)) {
          return true;
        }
      }

      recursionStack.delete(node);
      return false;
    };

    for (const node of inheritanceGraph.keys()) {
      if (!visited.has(node)) {
        if (hasCycle(node)) {
          errors.push({
            type: 'error',
            category: 'relationship',
            message: 'Inheritance cycle detected in class hierarchy',
            suggestion: 'Remove circular inheritance relationships',
          });
          break;
        }
      }
    }

    // Check for relationships pointing to non-existent classes
    this.classRelationships.forEach(rel => {
      const sourceExists = this.classes.some(c => c.id === rel.sourceId);
      const targetExists = this.classes.some(c => c.id === rel.targetId);

      if (!sourceExists) {
        errors.push({
          type: 'error',
          category: 'relationship',
          message: `Class relationship source "${rel.sourceId}" does not exist`,
          elementId: rel.id,
          suggestion: 'Remove or fix the relationship',
        });
      }

      if (!targetExists) {
        errors.push({
          type: 'error',
          category: 'relationship',
          message: `Class relationship target "${rel.targetId}" does not exist`,
          elementId: rel.id,
          suggestion: 'Remove or fix the relationship',
        });
      }
    });

    return { errors, warnings };
  }
}
