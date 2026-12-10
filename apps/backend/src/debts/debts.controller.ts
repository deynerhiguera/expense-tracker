import {
  Controller,
  Get,
  Post,
  Body,
  Patch,
  Param,
  Delete,
} from '@nestjs/common';
import { DebtsService } from './debts.service';
import { CreateDebtDto } from './dto/create-debt.dto';
import { UpdateDebtDto } from './dto/update-debt.dto';
import { SetInstallmentPaidDto } from './dto/set-installment-paid.dto';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import type { AuthenticatedUser } from '../auth/decorators/current-user.decorator';

@Controller('debts')
export class DebtsController {
  constructor(private readonly debtsService: DebtsService) {}

  @Post()
  create(
    @CurrentUser() user: AuthenticatedUser,
    @Body() createDebtDto: CreateDebtDto,
  ) {
    return this.debtsService.create(user.id, createDebtDto);
  }

  @Get()
  findAll(@CurrentUser() user: AuthenticatedUser) {
    return this.debtsService.findAll(user.id);
  }

  @Patch(':id')
  update(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id') id: string,
    @Body() updateDebtDto: UpdateDebtDto,
  ) {
    return this.debtsService.update(id, user.id, updateDebtDto);
  }

  @Patch(':id/installments/:period')
  setInstallmentPaid(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id') id: string,
    @Param('period') period: string,
    @Body() dto: SetInstallmentPaidDto,
  ) {
    return this.debtsService.setInstallmentPaid(id, user.id, period, dto);
  }

  @Post(':id/restore')
  restore(@CurrentUser() user: AuthenticatedUser, @Param('id') id: string) {
    return this.debtsService.restore(id, user.id);
  }

  // Archives the debt (soft delete); see DebtsService.remove.
  @Delete(':id')
  remove(@CurrentUser() user: AuthenticatedUser, @Param('id') id: string) {
    return this.debtsService.remove(id, user.id);
  }
}
