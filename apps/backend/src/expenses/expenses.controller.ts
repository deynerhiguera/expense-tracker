import {
  Controller,
  Get,
  Post,
  Body,
  Patch,
  Param,
  Delete,
  Query,
} from '@nestjs/common';
import { ExpensesService } from './expenses.service';
import { CreateExpenseDto } from './dto/create-expense.dto';
import { UpdateExpenseDto } from './dto/update-expense.dto';

@Controller('expenses')
export class ExpensesController {
  constructor(private readonly expensesService: ExpensesService) {}

  @Post()
  create(@Body() createExpenseDto: CreateExpenseDto) {
    const userId = 'test-user';
    return this.expensesService.create(userId, createExpenseDto);
  }

  @Get()
  findAll() {
    const userId = 'test-user';
    return this.expensesService.findAll(userId);
  }

  @Get(':id')
  findOne(@Param('id') id: string) {
    const userId = 'test-user';
    return this.expensesService.findOne(id, userId);
  }

  @Patch(':id')
  update(
    @Param('id') id: string,
    @Body() updateExpenseDto: UpdateExpenseDto,
  ) {
    const userId = 'test-user';
    return this.expensesService.update(id, userId, updateExpenseDto);
  }

  @Delete(':id')
  remove(@Param('id') id: string) {
    const userId = 'test-user';
    return this.expensesService.remove(id, userId);
  }

  @Get('monthly/total')
  monthlyTotal(@Query('date') date: string) {
    const userId = 'test-user';
    return this.expensesService.getMonthlyTotal(userId, new Date(date));
  }

  @Get('monthly/category')
  monthlyByCategory(@Query('date') date: string) {
    const userId = 'test-user';
    return this.expensesService.getByCategory(userId, new Date(date));
  }
}
