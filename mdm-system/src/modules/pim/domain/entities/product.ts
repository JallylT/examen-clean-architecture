import { EanCode, EntityId } from '@mdm-core/domain/shared-kernel/value-objects';

export enum AttributeType {
  STRING = 'STRING',
  NUMBER = 'NUMBER',
  BOOLEAN = 'BOOLEAN',
  ENUM = 'ENUM'
}

export interface ValidationRule {
  type: 'min' | 'max' | 'pattern' | 'enum';
  value: any;
  message: string;
}

export interface AttributeDefinition {
  key: string;
  label: string;
  type: AttributeType;
  required: boolean;
  validationRules?: ValidationRule[];
  enumValues?: string[];
}

export class Typology {
  private constructor(
    public readonly id: EntityId,
    public readonly name: string,
    public readonly attributeDefinitions: AttributeDefinition[],
    public readonly createdAt: Date
  ) {}

  static create(params: {
    id?: string;
    name: string;
    attributeDefinitions: AttributeDefinition[];
  }): Typology {
    if (!params.name || params.name.trim().length === 0) {
      throw new Error('Typology name is required');
    }

    if (!params.attributeDefinitions || params.attributeDefinitions.length === 0) {
      throw new Error('Typology must have at least one attribute definition');
    }

    return new Typology(
      EntityId.create(params.id),
      params.name,
      params.attributeDefinitions,
      new Date()
    );
  }

  validateAttributes(attributes: Record<string, any>): { valid: boolean; errors: string[] } {
    const errors: string[] = [];

    for (const attrDef of this.attributeDefinitions) {
      const value = attributes[attrDef.key];

      if (attrDef.required && (value === undefined || value === null)) {
        errors.push(`Attribute '${attrDef.label}' is required`);
        continue;
      }

      if (value !== undefined && value !== null) {
        if (!this.validateAttributeType(attrDef, value)) {
          errors.push(`Attribute '${attrDef.label}' has invalid type`);
        }

        if (attrDef.validationRules) {
          for (const rule of attrDef.validationRules) {
            if (!this.validateRule(rule, value)) {
              errors.push(rule.message);
            }
          }
        }
      }
    }

    return {
      valid: errors.length === 0,
      errors
    };
  }

  private validateAttributeType(attrDef: AttributeDefinition, value: any): boolean {
    switch (attrDef.type) {
      case AttributeType.STRING:
        return typeof value === 'string';
      case AttributeType.NUMBER:
        return typeof value === 'number' && !isNaN(value);
      case AttributeType.BOOLEAN:
        return typeof value === 'boolean';
      case AttributeType.ENUM:
        return attrDef.enumValues?.includes(value) ?? false;
      default:
        return false;
    }
  }

  private validateRule(rule: ValidationRule, value: any): boolean {
    switch (rule.type) {
      case 'min':
        return typeof value === 'number' ? value >= rule.value : value.length >= rule.value;
      case 'max':
        return typeof value === 'number' ? value <= rule.value : value.length <= rule.value;
      case 'pattern':
        return new RegExp(rule.value).test(value);
      case 'enum':
        return rule.value.includes(value);
      default:
        return true;
    }
  }
}

export class Product {
  private constructor(
    public readonly id: EntityId,
    public readonly eanCode: EanCode,
    public readonly name: string,
    public readonly typologyId: EntityId,
    public readonly attributes: Record<string, any>,
    public readonly createdAt: Date,
    public updatedAt: Date
  ) {}

  static create(params: {
    id?: string;
    eanCode: string;
    name: string;
    typologyId: string;
    attributes: Record<string, any>;
    typology: Typology;
  }): Product {
    if (!params.name || params.name.trim().length === 0) {
      throw new Error('Product name is required');
    }

    const eanCode = EanCode.create(params.eanCode);

    const validation = params.typology.validateAttributes(params.attributes);
    if (!validation.valid) {
      throw new Error(`Invalid product attributes: ${validation.errors.join(', ')}`);
    }

    return new Product(
      EntityId.create(params.id),
      eanCode,
      params.name,
      EntityId.create(params.typologyId),
      params.attributes,
      new Date(),
      new Date()
    );
  }

  update(params: {
    name?: string;
    attributes?: Record<string, any>;
    typology: Typology;
  }): Product {
    const newName = params.name ?? this.name;
    const newAttributes = params.attributes ?? this.attributes;

    const validation = params.typology.validateAttributes(newAttributes);
    if (!validation.valid) {
      throw new Error(`Invalid product attributes: ${validation.errors.join(', ')}`);
    }

    return new Product(
      this.id,
      this.eanCode,
      newName,
      this.typologyId,
      newAttributes,
      this.createdAt,
      new Date()
    );
  }
}
