# Skill: add-feature-slice

Scaffolds all files for a new vertical slice in a named module, following the clean architecture + VSA conventions of the ENVOY platform.

## Usage

```
add a feature slice for [slice-name] in the [module-name] module
```

Example: "add a feature slice for pause-hunt in the indiana module"

## What this skill generates

For a slice named `{slice-name}` in module `{module}`:

```
src/modules/{module}/features/{slice-name}/
├── {slice-name}.controller.ts     ← Presentation layer
├── {slice-name}.handler.ts        ← Application layer (command or query handler)
├── {slice-name}.command.ts        ← Command or Query DTO
├── {slice-name}.response.ts       ← Response DTO
├── {slice-name}.spec.ts           ← Unit test file
└── README.md                      ← Slice purpose and notes
```

## Template for each file

### controller.ts
```typescript
import { Controller, Post, Body, UseGuards } from '@nestjs/common';
import { CommandBus } from '@nestjs/cqrs';
import { JwtAuthGuard } from '../../infrastructure/guards/jwt-auth.guard';
import { TenantContext } from '../../infrastructure/decorators/tenant-context.decorator';
import { {SliceName}Command } from './{slice-name}.command';
import { {SliceName}Response } from './{slice-name}.response';

@Controller('{route}')
@UseGuards(JwtAuthGuard)
export class {SliceName}Controller {
  constructor(private readonly commandBus: CommandBus) {}

  @Post()
  async handle(
    @Body() dto: {SliceName}Command,
    @TenantContext() tenantId: string,
  ): Promise<{SliceName}Response> {
    return this.commandBus.execute(new {SliceName}Command({ ...dto, tenantId }));
  }
}
```

### handler.ts
```typescript
import { CommandHandler, ICommandHandler } from '@nestjs/cqrs';
import { {SliceName}Command } from './{slice-name}.command';
import { {SliceName}Response } from './{slice-name}.response';

@CommandHandler({SliceName}Command)
export class {SliceName}Handler implements ICommandHandler<{SliceName}Command> {
  constructor(
    // inject repository ports here — never concrete implementations
  ) {}

  async execute(command: {SliceName}Command): Promise<{SliceName}Response> {
    // 1. Load domain entity via repository port
    // 2. Execute domain logic on entity
    // 3. Persist via repository port
    // 4. Publish domain events if needed
    // 5. Return response DTO
    throw new Error('Not implemented');
  }
}
```

### spec.ts
```typescript
import { {SliceName}Handler } from './{slice-name}.handler';
import { {SliceName}Command } from './{slice-name}.command';

describe('{SliceName}Handler', () => {
  let handler: {SliceName}Handler;

  beforeEach(() => {
    // set up handler with mocked repository ports
  });

  it('should [describe expected behaviour]', async () => {
    // Arrange
    const command = new {SliceName}Command({ /* test data */ });

    // Act
    const result = await handler.execute(command);

    // Assert
    expect(result).toBeDefined();
  });
});
```

## Rules to follow when generating

1. The handler imports repository **ports** (interfaces), not concrete implementations
2. No framework imports (`@nestjs/*`, `drizzle`, etc.) in the handler or command files
3. The test file is created with a failing placeholder test — do not skip it
4. Command/Query DTOs use plain TypeScript classes with class-validator decorators
5. Naming: `{SliceName}` is PascalCase of the slice name. `{slice-name}` is kebab-case.
6. After generating, remind the developer to register the handler and controller in the module's NestJS module file
