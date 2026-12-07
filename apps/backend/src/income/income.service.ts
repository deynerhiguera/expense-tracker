import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { Income } from './schemas/income.schema';
import { CreateIncomeDto } from './dto/create-income.dto';
import { UpdateIncomeDto } from './dto/update-income.dto';
import { LocalRange } from '../common/dates';

@Injectable()
export class IncomeService {
  constructor(@InjectModel(Income.name) private incomeModel: Model<Income>) {}

  async create(userId: string, createIncomeDto: CreateIncomeDto) {
    const income = new this.incomeModel({
      ...createIncomeDto,
      userId,
    });
    return income.save();
  }

  async findAll(userId: string) {
    return this.incomeModel.find({ userId }).sort({ date: -1 });
  }

  async findOne(id: string, userId: string) {
    return this.incomeModel.findOne({ _id: id, userId });
  }

  async update(id: string, userId: string, updateIncomeDto: UpdateIncomeDto) {
    return this.incomeModel.findOneAndUpdate(
      { _id: id, userId },
      updateIncomeDto,
      { new: true },
    );
  }

  async remove(id: string, userId: string) {
    return this.incomeModel.findOneAndDelete({ _id: id, userId });
  }

  async getMonthlyTotal(userId: string, { start, end }: LocalRange) {
    return this.incomeModel.aggregate([
      {
        $match: {
          userId,
          date: { $gte: start, $lte: end },
        },
      },
      { $group: { _id: null, total: { $sum: '$amount' } } },
    ]);
  }
}
