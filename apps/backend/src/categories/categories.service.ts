import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { Category } from './schemas/category.schema';
import { CreateCategoryDto } from './dto/create-category.dto';
import { UpdateCategoryDto } from './dto/update-category.dto';

@Injectable()
export class CategoriesService {
  constructor(@InjectModel(Category.name) private categoryModel: Model<Category>) {}

  async create(userId: string, createCategoryDto: CreateCategoryDto) {
    const category = new this.categoryModel({
      ...createCategoryDto,
      userId,
    });
    return category.save();
  }

  async findAll(userId: string) {
    return this.categoryModel.find({ userId });
  }

  async findOne(id: string, userId: string) {
    return this.categoryModel.findOne({ _id: id, userId });
  }

  async update(id: string, userId: string, updateCategoryDto: UpdateCategoryDto) {
    return this.categoryModel.findOneAndUpdate(
      { _id: id, userId },
      updateCategoryDto,
      { new: true },
    );
  }

  async remove(id: string, userId: string) {
    return this.categoryModel.findOneAndDelete({ _id: id, userId });
  }
}
