import type { DataTypes, Model } from 'sequelize';

/** The `DataTypes` namespace each model factory receives: `(sequelize, DataTypes) => …`. */
export type DataTypesModule = typeof DataTypes;

declare module 'sequelize/types/model' {
  // Type parameters must match Sequelize's declaration for the interfaces to merge.
  interface ModelAttributeColumnOptions<M extends Model = Model> {
    /**
     * Documentation only: says whether the app must supply the value. Sequelize ignores it;
     * `allowNull: false` and the validators are what enforce it.
     */
    required?: boolean;
  }
}

/** Throws unless the value is null or an array of strings (JSON list columns). */
export function assertStringList(value: unknown, message: string): void {
  if (value == null) return;
  if (!Array.isArray(value) || value.some((item) => typeof item !== 'string')) {
    throw new Error(message);
  }
}
