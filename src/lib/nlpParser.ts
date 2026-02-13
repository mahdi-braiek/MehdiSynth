import type { 
  ParsedElements, 
  UMLActor, 
  UMLUseCase, 
  UMLClass, 
  UMLAttribute, 
  UMLMethod, 
  UMLRelationship, 
  UMLClassRelationship 
} from '@/types/uml.types';

// Common patterns for identifying actors
const actorPatterns = [
  /^(?:the\s+)?(user|customer|admin|administrator|manager|system|guest|member|customer|client|server|database|api|third[-\s]?party)(?:\s+\w+)?/i,
  /^(?:the\s+)?(\w+)\s+(?:user|actor|person|role)/i,
];

// Action verbs that indicate use cases
const actionVerbs = [
  'create', 'read', 'update', 'delete', 'view', 'manage', 'process', 'handle',
  'generate', 'send', 'receive', 'validate', 'authenticate', 'authorize',
  'search', 'filter', 'sort', 'export', 'import', 'login', 'logout',
  'register', 'subscribe', 'unsubscribe', 'pay', 'checkout', 'book',
  'schedule', 'notify', 'report', 'analyze', 'monitor', 'configure'
];

// Entity indicators
const entityIndicators = [
  'system', 'module', 'component', 'service', 'controller', 'model',
  'entity', 'class', 'object', 'database', 'table', 'repository'
];

// Relationship indicators
const relationshipPatterns = [
  { pattern: /(\w+)\s+(?:can|may|might|could|should|must|will)\s+(?:be able to)?\s*(\w+)/i, type: 'capability' },
  { pattern: /(\w+)\s+(?:is|are)\s+(?:a|an)\s+(?:type|kind)\s+of\s+(\w+)/i, type: 'inheritance' },
  { pattern: /(\w+)\s+(?:has|have|contains?|includes?)\s+(?:a|an|the)?\s*(\w+)/i, type: 'composition' },
  { pattern: /(\w+)\s+(?:uses?|utilizes?|depends?\s+on)\s+(?:the)?\s*(\w+)/i, type: 'dependency' },
  { pattern: /(\w+)\s+(?:sends?|transmits?|passes?)\s+(?:\w+\s+)?to\s+(\w+)/i, type: 'association' },
];

export class NLParser {
  private text: string;
  private sentences: string[];

  constructor(requirementsText: string) {
    this.text = requirementsText.toLowerCase();
    this.sentences = this.tokenizeSentences(requirementsText);
  }

  private tokenizeSentences(_text: string): string[] {
    // Split by sentence delimiters and filter empty sentences
    return this.text
      .split(/[.!?]+/)
      .map(s => s.trim())
      .filter(s => s.length > 0);
  }

  parse(): ParsedElements {
    return {
      actors: this.extractActors(),
      actions: this.extractActions(),
      entities: this.extractEntities(),
      relationships: this.extractRelationships(),
    };
  }

  private extractActors(): string[] {
    const actors = new Set<string>();
    
    // Pattern-based extraction
    for (const sentence of this.sentences) {
      // Check for explicit actor mentions
      for (const pattern of actorPatterns) {
        const match = sentence.match(pattern);
        if (match) {
          actors.add(this.capitalizeFirst(match[1]));
        }
      }

      // Look for "as a [role]" patterns
      const asAMatch = sentence.match(/as\s+(?:a|an)\s+(\w+(?:\s+\w+)?)/i);
      if (asAMatch) {
        actors.add(this.capitalizeFirst(asAMatch[1]));
      }

      // Look for subject at the beginning of sentences
      const subjectMatch = sentence.match(/^(?:the\s+)?(\w+)\s+(?:can|should|must|needs?\s+to|wants?\s+to)/i);
      if (subjectMatch) {
        const potentialActor = subjectMatch[1];
        if (!actionVerbs.includes(potentialActor)) {
          actors.add(this.capitalizeFirst(potentialActor));
        }
      }
    }

    return Array.from(actors);
  }

  private extractActions(): string[] {
    const actions = new Set<string>();
    
    for (const sentence of this.sentences) {
      // Look for action verb patterns
      for (const verb of actionVerbs) {
        const pattern = new RegExp(`(?:can|should|must|needs?\s+to|wants?\s+to|able\s+to)?\\s*(${verb}\\w*)`, 'i');
        const match = sentence.match(pattern);
        if (match) {
          // Extract the full action phrase
          const actionPhrase = this.extractActionPhrase(sentence, match[1]);
          actions.add(this.capitalizeFirst(actionPhrase));
        }
      }

      // Look for "[actor] can [action]" patterns
      const actionMatch = sentence.match(/\w+\s+(?:can|should|must)\s+(\w+(?:\s+\w+){0,5})/i);
      if (actionMatch) {
        actions.add(this.capitalizeFirst(actionMatch[1]));
      }
    }

    return Array.from(actions);
  }

  private extractActionPhrase(sentence: string, verb: string): string {
    // Try to capture the object of the action
    const pattern = new RegExp(`${verb}\\s+(\\w+(?:\\s+\\w+){0,4})`, 'i');
    const match = sentence.match(pattern);
    if (match) {
      return `${verb} ${match[1]}`;
    }
    return verb;
  }

  private extractEntities(): string[] {
    const entities = new Set<string>();
    
    for (const sentence of this.sentences) {
      // Look for entity indicators
      for (const indicator of entityIndicators) {
        const pattern = new RegExp(`(\\w+)\\s+${indicator}`, 'i');
        const match = sentence.match(pattern);
        if (match) {
          entities.add(this.capitalizeFirst(match[1]));
        }
      }

      // Look for noun phrases that could be classes
      const nounMatch = sentence.match(/(?:the|a|an)\s+(\w+)\s+(?:class|model|entity|object)/i);
      if (nounMatch) {
        entities.add(this.capitalizeFirst(nounMatch[1]));
      }

      // Extract potential data objects (often followed by "information" or "data")
      const dataMatch = sentence.match(/(\w+)\s+(?:information|data|details|records?)/i);
      if (dataMatch) {
        entities.add(this.capitalizeFirst(dataMatch[1]));
      }
    }

    return Array.from(entities);
  }

  private extractRelationships(): Array<{ source: string; target: string; type: string; action?: string }> {
    const relationships: Array<{ source: string; target: string; type: string; action?: string }> = [];
    
    for (const sentence of this.sentences) {
      for (const { pattern, type } of relationshipPatterns) {
        const match = sentence.match(pattern);
        if (match) {
          relationships.push({
            source: this.capitalizeFirst(match[1]),
            target: this.capitalizeFirst(match[2]),
            type,
          });
        }
      }

      // Look for interaction patterns
      const interactionMatch = sentence.match(/(\w+)\s+(?:interacts?\s+with|communicates?\s+with|calls?)\s+(\w+)/i);
      if (interactionMatch) {
        relationships.push({
          source: this.capitalizeFirst(interactionMatch[1]),
          target: this.capitalizeFirst(interactionMatch[2]),
          type: 'association',
        });
      }
    }

    return relationships;
  }

  private capitalizeFirst(str: string): string {
    return str.charAt(0).toUpperCase() + str.slice(1).toLowerCase();
  }
}

// Generate UML elements from parsed results
export function generateUMLElements(parsed: ParsedElements): {
  actors: UMLActor[];
  useCases: UMLUseCase[];
  classes: UMLClass[];
  relationships: UMLRelationship[];
  classRelationships: UMLClassRelationship[];
} {
  const actors: UMLActor[] = parsed.actors.map((name, index) => ({
    id: `actor-${index}`,
    name,
    description: `Actor: ${name}`,
  }));

  const useCases: UMLUseCase[] = parsed.actions.map((name, index) => ({
    id: `usecase-${index}`,
    name,
    description: `Use case: ${name}`,
    actorIds: [], // Will be populated based on relationships
  }));

  const classes: UMLClass[] = parsed.entities.map((name, index) => ({
    id: `class-${index}`,
    name,
    attributes: inferAttributes(name),
    methods: inferMethods(name),
  }));

  // Create relationships between actors and use cases
  const relationships: UMLRelationship[] = [];
  parsed.relationships.forEach((rel, index) => {
    const sourceActor = actors.find(a => a.name.toLowerCase() === rel.source.toLowerCase());
    const targetUseCase = useCases.find(uc => uc.name.toLowerCase().includes(rel.target.toLowerCase()));
    
    if (sourceActor && targetUseCase) {
      relationships.push({
        id: `rel-${index}`,
        sourceId: sourceActor.id,
        targetId: targetUseCase.id,
        type: 'association',
        label: rel.action,
      });
      // Link use case to actor
      if (!targetUseCase.actorIds.includes(sourceActor.id)) {
        targetUseCase.actorIds.push(sourceActor.id);
      }
    }
  });

  // Create class relationships
  const classRelationships: UMLClassRelationship[] = parsed.relationships
    .filter(rel => rel.type === 'inheritance' || rel.type === 'composition' || rel.type === 'dependency')
    .map((rel, index) => {
      const sourceClass = classes.find(c => c.name.toLowerCase() === rel.source.toLowerCase());
      const targetClass = classes.find(c => c.name.toLowerCase() === rel.target.toLowerCase());
      
      if (sourceClass && targetClass) {
        return {
          id: `class-rel-${index}`,
          sourceId: sourceClass.id,
          targetId: targetClass.id,
          type: rel.type as 'inheritance' | 'composition' | 'dependency' | 'association' | 'aggregation',
        };
      }
      return null;
    })
    .filter((rel): rel is UMLClassRelationship => rel !== null);

  return { actors, useCases, classes, relationships, classRelationships };
}

// Infer common attributes based on class name
function inferAttributes(className: string): UMLAttribute[] {
  const commonAttributes: Record<string, UMLAttribute[]> = {
    'user': [
      { id: 'attr-1', name: 'id', type: 'int', visibility: 'private' },
      { id: 'attr-2', name: 'username', type: 'string', visibility: 'private' },
      { id: 'attr-3', name: 'email', type: 'string', visibility: 'private' },
      { id: 'attr-4', name: 'password', type: 'string', visibility: 'private' },
    ],
    'product': [
      { id: 'attr-1', name: 'id', type: 'int', visibility: 'private' },
      { id: 'attr-2', name: 'name', type: 'string', visibility: 'private' },
      { id: 'attr-3', name: 'price', type: 'decimal', visibility: 'private' },
      { id: 'attr-4', name: 'description', type: 'string', visibility: 'private' },
    ],
    'order': [
      { id: 'attr-1', name: 'id', type: 'int', visibility: 'private' },
      { id: 'attr-2', name: 'orderDate', type: 'DateTime', visibility: 'private' },
      { id: 'attr-3', name: 'totalAmount', type: 'decimal', visibility: 'private' },
      { id: 'attr-4', name: 'status', type: 'string', visibility: 'private' },
    ],
    'customer': [
      { id: 'attr-1', name: 'id', type: 'int', visibility: 'private' },
      { id: 'attr-2', name: 'name', type: 'string', visibility: 'private' },
      { id: 'attr-3', name: 'phone', type: 'string', visibility: 'private' },
      { id: 'attr-4', name: 'address', type: 'string', visibility: 'private' },
    ],
  };

  const lowerName = className.toLowerCase();
  if (commonAttributes[lowerName]) {
    return commonAttributes[lowerName];
  }

  // Default attributes for unknown classes
  return [
    { id: 'attr-1', name: 'id', type: 'int', visibility: 'private' },
    { id: 'attr-2', name: 'name', type: 'string', visibility: 'private' },
  ];
}

// Infer common methods based on class name
function inferMethods(className: string): UMLMethod[] {
  const commonMethods: Record<string, UMLMethod[]> = {
    'user': [
      { id: 'meth-1', name: 'login', returnType: 'bool', visibility: 'public', parameters: [{ name: 'username', type: 'string' }, { name: 'password', type: 'string' }] },
      { id: 'meth-2', name: 'logout', returnType: 'void', visibility: 'public', parameters: [] },
      { id: 'meth-3', name: 'updateProfile', returnType: 'void', visibility: 'public', parameters: [{ name: 'data', type: 'object' }] },
    ],
    'product': [
      { id: 'meth-1', name: 'getPrice', returnType: 'decimal', visibility: 'public', parameters: [] },
      { id: 'meth-2', name: 'updateStock', returnType: 'void', visibility: 'public', parameters: [{ name: 'quantity', type: 'int' }] },
      { id: 'meth-3', name: 'getDetails', returnType: 'string', visibility: 'public', parameters: [] },
    ],
    'order': [
      { id: 'meth-1', name: 'placeOrder', returnType: 'bool', visibility: 'public', parameters: [] },
      { id: 'meth-2', name: 'cancelOrder', returnType: 'bool', visibility: 'public', parameters: [] },
      { id: 'meth-3', name: 'calculateTotal', returnType: 'decimal', visibility: 'private', parameters: [] },
    ],
    'customer': [
      { id: 'meth-1', name: 'placeOrder', returnType: 'Order', visibility: 'public', parameters: [{ name: 'products', type: 'List<Product>' }] },
      { id: 'meth-2', name: 'getOrderHistory', returnType: 'List<Order>', visibility: 'public', parameters: [] },
    ],
  };

  const lowerName = className.toLowerCase();
  if (commonMethods[lowerName]) {
    return commonMethods[lowerName];
  }

  // Default methods for unknown classes
  return [
    { id: 'meth-1', name: 'getId', returnType: 'int', visibility: 'public', parameters: [] },
    { id: 'meth-2', name: 'setId', returnType: 'void', visibility: 'public', parameters: [{ name: 'id', type: 'int' }] },
  ];
}
