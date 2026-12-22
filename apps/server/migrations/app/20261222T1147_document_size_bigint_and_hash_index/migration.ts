#!/usr/bin/env -S node
import type { Contract as End } from '../../snapshots/2aef4e716f64979d7281f4e35acad37a441ce42e0e2b28b4f9c112ed7d6ea165/contract';
import endContract from '../../snapshots/2aef4e716f64979d7281f4e35acad37a441ce42e0e2b28b4f9c112ed7d6ea165/contract.json' with { type: 'json' };
import type { Contract as Start } from '../../snapshots/e4f5ed39a3e6ba38393d5a8bce15e3d34a36dcc6609276813970e2c73e7057df/contract';
import startContract from '../../snapshots/e4f5ed39a3e6ba38393d5a8bce15e3d34a36dcc6609276813970e2c73e7057df/contract.json' with { type: 'json' };
import { Migration, MigrationCLI } from '@prisma/orm-postgres/migration';

export default class M extends Migration<Start, End> {
  override readonly startContractJson = startContract;
  override readonly endContractJson = endContract;

  override get operations() {
    return [
      this.alterColumnType({
        schema: 'public',
        table: 't_document',
        column: 'size_bytes',
        options: {
          qualifiedTargetType: 'int8',
          formatTypeExpected: 'bigint',
          rawTargetTypeForLabel: 'int8',
        },
      }),
      this.setDefault({
        schema: 'public',
        table: 't_document',
        column: 'size_bytes',
        defaultSql: "DEFAULT '0'",
        operationClass: 'widening',
      }),
      this.createIndex({
        schema: 'public',
        table: 't_document',
        index: 't_document_dataset_id_file_hash_idx_e7f45128',
        columns: ['dataset_id', 'file_hash'],
      }),
    ];
  }
}

MigrationCLI.run(import.meta.url, M);
