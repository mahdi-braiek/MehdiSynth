import type { 
  UMLActor, 
  UMLUseCase, 
  UMLClass, 
  UMLRelationship, 
  UMLClassRelationship, 
  UMLLifeline, 
  UMLMessage 
} from '@/types/uml.types';

// Generate Mermaid syntax for Use Case Diagram
export function generateUseCaseDiagram(
  actors: UMLActor[],
  useCases: UMLUseCase[],
  relationships: UMLRelationship[]
): string {
  let mermaid = 'usecaseDiagram\n';

  // Add actors
  actors.forEach(actor => {
    mermaid += `  actor "${actor.name}" as ${actor.id}\n`;
  });

  // Group use cases by actor
  const useCasesByActor = new Map<string, UMLUseCase[]>();
  
  useCases.forEach(useCase => {
    if (useCase.actorIds.length === 0) {
      // Unassigned use cases - add to a default group
      const defaultGroup = 'system';
      if (!useCasesByActor.has(defaultGroup)) {
        useCasesByActor.set(defaultGroup, []);
      }
      useCasesByActor.get(defaultGroup)!.push(useCase);
    } else {
      useCase.actorIds.forEach(actorId => {
        if (!useCasesByActor.has(actorId)) {
          useCasesByActor.set(actorId, []);
        }
        useCasesByActor.get(actorId)!.push(useCase);
      });
    }
  });

  // Create packages for each actor's use cases
  useCasesByActor.forEach((useCases, actorId) => {
    const actor = actors.find(a => a.id === actorId);
    const packageName = actor ? actor.name : 'System';
    
    mermaid += `  package "${packageName}" {\n`;
    useCases.forEach(useCase => {
      mermaid += `    usecase "${useCase.name}" as ${useCase.id}\n`;
    });
    mermaid += `  }\n`;
  });

  // Add relationships
  relationships.forEach(rel => {
    const source = actors.find(a => a.id === rel.sourceId)?.id || rel.sourceId;
    const target = useCases.find(uc => uc.id === rel.targetId)?.id || rel.targetId;
    
    if (rel.type === 'association') {
      mermaid += `  ${source} --> ${target}`;
      if (rel.label) {
        mermaid += ` : ${rel.label}`;
      }
      mermaid += '\n';
    } else if (rel.type === 'include') {
      mermaid += `  ${source} ..> ${target} : <<include>>\n`;
    } else if (rel.type === 'extend') {
      mermaid += `  ${source} ..> ${target} : <<extend>>\n`;
    }
  });

  // Add direct actor-usecase connections if not already defined
  useCases.forEach(useCase => {
    useCase.actorIds.forEach(actorId => {
      const existingRel = relationships.find(r => 
        r.sourceId === actorId && r.targetId === useCase.id
      );
      if (!existingRel) {
        mermaid += `  ${actorId} --> ${useCase.id}\n`;
      }
    });
  });

  return mermaid;
}

// Generate Mermaid syntax for Class Diagram
export function generateClassDiagram(
  classes: UMLClass[],
  relationships: UMLClassRelationship[]
): string {
  let mermaid = 'classDiagram\n';

  // Add classes with attributes and methods
  classes.forEach(cls => {
    mermaid += `  class ${cls.id} {\n`;
    
    // Add attributes
    cls.attributes.forEach(attr => {
      const visibility = getVisibilitySymbol(attr.visibility);
      mermaid += `    ${visibility}${attr.name}: ${attr.type}\n`;
    });

    // Add methods
    cls.methods.forEach(method => {
      const visibility = getVisibilitySymbol(method.visibility);
      const params = method.parameters.map(p => `${p.name}: ${p.type}`).join(', ');
      mermaid += `    ${visibility}${method.name}(${params}): ${method.returnType}\n`;
    });

    mermaid += `  }\n`;

    // Add class name label
    mermaid += `  ${cls.id} : ${cls.name}\n`;
  });

  // Add relationships
  relationships.forEach(rel => {
    const source = classes.find(c => c.id === rel.sourceId)?.id || rel.sourceId;
    const target = classes.find(c => c.id === rel.targetId)?.id || rel.targetId;
    
    switch (rel.type) {
      case 'inheritance':
        mermaid += `  ${target} <|-- ${source}\n`;
        break;
      case 'association':
        mermaid += `  ${source} --> ${target}`;
        if (rel.label) {
          mermaid += ` : ${rel.label}`;
        }
        if (rel.sourceMultiplicity || rel.targetMultiplicity) {
          mermaid += ` "${rel.sourceMultiplicity || ''}" -- "${rel.targetMultiplicity || ''}"`;
        }
        mermaid += '\n';
        break;
      case 'aggregation':
        mermaid += `  ${source} o-- ${target}`;
        if (rel.label) {
          mermaid += ` : ${rel.label}`;
        }
        mermaid += '\n';
        break;
      case 'composition':
        mermaid += `  ${source} *-- ${target}`;
        if (rel.label) {
          mermaid += ` : ${rel.label}`;
        }
        mermaid += '\n';
        break;
      case 'dependency':
        mermaid += `  ${source} ..> ${target}`;
        if (rel.label) {
          mermaid += ` : ${rel.label}`;
        }
        mermaid += '\n';
        break;
    }
  });

  return mermaid;
}

// Generate Mermaid syntax for Sequence Diagram
export function generateSequenceDiagram(
  lifelines: UMLLifeline[],
  messages: UMLMessage[]
): string {
  let mermaid = 'sequenceDiagram\n';

  // Add participants (lifelines)
  lifelines.forEach(lifeline => {
    const participantType = lifeline.type === 'actor' ? 'actor' : 'participant';
    mermaid += `  ${participantType} ${lifeline.id} as ${lifeline.name}\n`;
  });

  // Sort messages by sequence number
  const sortedMessages = [...messages].sort((a, b) => a.sequenceNumber - b.sequenceNumber);

  // Add messages
  sortedMessages.forEach(msg => {
    const arrow = getSequenceArrow(msg.type);
    mermaid += `  ${msg.sourceId}${arrow}${msg.targetId}: ${msg.name}\n`;
  });

  return mermaid;
}

// Helper function to get visibility symbol
function getVisibilitySymbol(visibility: 'public' | 'private' | 'protected'): string {
  switch (visibility) {
    case 'public': return '+';
    case 'private': return '-';
    case 'protected': return '#';
    default: return '+';
  }
}

// Helper function to get sequence diagram arrow
function getSequenceArrow(type: string): string {
  switch (type) {
    case 'sync': return '->>';
    case 'async': return '-)>';
    case 'return': return '-->>';
    case 'create': return '->>+';
    case 'destroy': return '->>-';
    default: return '->>';
  }
}

// Generate sequence diagram from use cases and actors
export function generateSequenceFromUseCase(
  useCase: UMLUseCase,
  actors: UMLActor[]
): { lifelines: UMLLifeline[]; messages: UMLMessage[] } {
  const lifelines: UMLLifeline[] = [];
  const messages: UMLMessage[] = [];

  // Add actor lifelines
  useCase.actorIds.forEach((actorId) => {
    const actor = actors.find(a => a.id === actorId);
    if (actor) {
      lifelines.push({
        id: actor.id,
        name: actor.name,
        type: 'actor',
      });
    }
  });

  // Add system lifeline
  const systemId = 'system';
  lifelines.push({
    id: systemId,
    name: 'System',
    type: 'object',
  });

  // Create a simple sequence
  if (lifelines.length > 0) {
    const primaryActor = lifelines[0];
    
    messages.push({
      id: 'msg-1',
      sequenceNumber: 1,
      sourceId: primaryActor.id,
      targetId: systemId,
      name: useCase.name,
      type: 'sync',
    });

    messages.push({
      id: 'msg-2',
      sequenceNumber: 2,
      sourceId: systemId,
      targetId: systemId,
      name: 'Process request',
      type: 'sync',
    });

    messages.push({
      id: 'msg-3',
      sequenceNumber: 3,
      sourceId: systemId,
      targetId: primaryActor.id,
      name: 'Return result',
      type: 'return',
    });
  }

  return { lifelines, messages };
}

// Export diagram as JSON (StarUML compatible format)
export function exportToJSON(
  actors: UMLActor[],
  useCases: UMLUseCase[],
  classes: UMLClass[],
  _relationships: UMLRelationship[],
  _classRelationships: UMLClassRelationship[]
): string {
  const exportData = {
    _type: 'UMLModel',
    name: 'Generated Model',
    ownedElements: [
      // Use Case Diagram
      {
        _type: 'UMLUseCaseDiagram',
        name: 'Use Case Diagram',
        ownedElements: [
          ...actors.map(actor => ({
            _type: 'UMLActor',
            name: actor.name,
            _id: actor.id,
          })),
          ...useCases.map(useCase => ({
            _type: 'UMLUseCase',
            name: useCase.name,
            _id: useCase.id,
          })),
        ],
      },
      // Class Diagram
      {
        _type: 'UMLClassDiagram',
        name: 'Class Diagram',
        ownedElements: classes.map(cls => ({
          _type: 'UMLClass',
          name: cls.name,
          _id: cls.id,
          attributes: cls.attributes.map(attr => ({
            _type: 'UMLAttribute',
            name: attr.name,
            type: attr.type,
            visibility: attr.visibility,
          })),
          operations: cls.methods.map(method => ({
            _type: 'UMLOperation',
            name: method.name,
            returnType: method.returnType,
            visibility: method.visibility,
            parameters: method.parameters.map(param => ({
              _type: 'UMLParameter',
              name: param.name,
              type: param.type,
            })),
          })),
        })),
      },
    ],
  };

  return JSON.stringify(exportData, null, 2);
}

// Export to StarUML .mdj format
export function exportToMDJ(
  actors: UMLActor[],
  useCases: UMLUseCase[],
  classes: UMLClass[],
  _relationships: UMLRelationship[],
  _classRelationships: UMLClassRelationship[]
): string {
  const project = {
    _type: 'Project',
    _id: 'project-1',
    name: 'GeneratedUMLProject',
    ownedElements: [
      {
        _type: 'UMLModel',
        _id: 'model-1',
        name: 'Model',
        ownedElements: [
          // Use Case Diagram
          {
            _type: 'UMLUseCaseDiagram',
            _id: 'uc-diagram-1',
            name: 'UseCaseDiagram1',
            ownedElements: [
              ...actors.map(actor => ({
                _type: 'UMLActor',
                _id: actor.id,
                name: actor.name,
                stereotypes: '',
                visibility: 'public',
              })),
              ...useCases.map(useCase => ({
                _type: 'UMLUseCase',
                _id: useCase.id,
                name: useCase.name,
                stereotypes: '',
                visibility: 'public',
              })),
            ],
          },
          // Class Diagram
          {
            _type: 'UMLClassDiagram',
            _id: 'class-diagram-1',
            name: 'ClassDiagram1',
            ownedElements: classes.map((cls) => ({
              _type: 'UMLClass',
              _id: cls.id,
              name: cls.name,
              visibility: 'public',
              attributes: cls.attributes.map((attr, aidx) => ({
                _type: 'UMLAttribute',
                _id: `${cls.id}-attr-${aidx}`,
                name: attr.name,
                visibility: attr.visibility,
                type: attr.type,
              })),
              operations: cls.methods.map((method, midx) => ({
                _type: 'UMLOperation',
                _id: `${cls.id}-op-${midx}`,
                name: method.name,
                visibility: method.visibility,
                returnType: method.returnType,
                parameters: method.parameters.map((param, pidx) => ({
                  _type: 'UMLParameter',
                  _id: `${cls.id}-op-${midx}-param-${pidx}`,
                  name: param.name,
                  type: param.type,
                })),
              })),
            })),
          },
        ],
      },
    ],
  };

  return JSON.stringify(project, null, 2);
}
