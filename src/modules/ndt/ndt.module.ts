import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { NdtService, NdtServiceSchema } from '../../database/schemas';
import { NdtServicesController, NdtServicesService } from './ndt.controller';

@Module({
  imports: [MongooseModule.forFeature([{ name: NdtService.name, schema: NdtServiceSchema }])],
  controllers: [NdtServicesController],
  providers: [NdtServicesService],
  exports: [NdtServicesService],
})
export class NdtModule {}
