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
import { IncomeService } from './income.service';
import { CreateIncomeDto } from './dto/create-income.dto';
import { UpdateIncomeDto } from './dto/update-income.dto';

@Controller('income')
export class IncomeController {
  constructor(private readonly incomeService: IncomeService) {}

  @Post()
  create(@Body() createIncomeDto: CreateIncomeDto) {
    const userId = 'test-user';
    return this.incomeService.create(userId, createIncomeDto);
  }

  @Get()
  findAll() {
    const userId = 'test-user';
    return this.incomeService.findAll(userId);
  }

  @Get(':id')
  findOne(@Param('id') id: string) {
    const userId = 'test-user';
    return this.incomeService.findOne(id, userId);
  }

  @Patch(':id')
  update(
    @Param('id') id: string,
    @Body() updateIncomeDto: UpdateIncomeDto,
  ) {
    const userId = 'test-user';
    return this.incomeService.update(id, userId, updateIncomeDto);
  }

  @Delete(':id')
  remove(@Param('id') id: string) {
    const userId = 'test-user';
    return this.incomeService.remove(id, userId);
  }

  @Get('monthly/total')
  monthlyTotal(@Query('date') date: string) {
    const userId = 'test-user';
    return this.incomeService.getMonthlyTotal(userId, new Date(date));
  }
}
