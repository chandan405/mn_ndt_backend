import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { Industry, IndustrySchema } from '../../database/schemas';
import { IndustriesController, IndustriesService } from './industries.controller';

@Module({
  imports: [MongooseModule.forFeature([{ name: Industry.name, schema: IndustrySchema }])],
  controllers: [IndustriesController],
  providers: [IndustriesService],
  exports: [IndustriesService],
})
export class IndustriesModule {}
