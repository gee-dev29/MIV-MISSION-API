import { Controller, Get, Param, Query, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOkResponse, ApiTags } from '@nestjs/swagger';
import { ReportsService } from './reports.service';
import { ReportPeriodQueryDto } from './dto/report-period-query.dto';
import { MissionFieldNeedAnalyticsResponseDto } from './dto/mission-field-need-analytics-response.dto';
import { MissionFieldSummaryResponseDto } from './dto/mission-field-summary-response.dto';
import { MissionFieldTrendsResponseDto } from './dto/mission-field-trends-response.dto';
import { ReportsOverviewResponseDto } from './dto/reports-overview-response.dto';
import { RequirePermissions } from '../common/decorators/permissions.decorator';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { PermissionsGuard } from '../common/guards/permissions.guard';
import { PermissionCode } from '../common/permissions/permission-catalog';

@ApiTags('reports')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, PermissionsGuard)
@Controller('reports')
export class ReportsController {
  constructor(private readonly reportsService: ReportsService) {}

  @Get('overview')
  @RequirePermissions(PermissionCode.REPORTS_OVERVIEW)
  @ApiOkResponse({ type: ReportsOverviewResponseDto })
  overview(@Query() query: ReportPeriodQueryDto) {
    return this.reportsService.overview(query.from, query.to);
  }

  @Get('mission-fields/:id/summary')
  @RequirePermissions(PermissionCode.REPORTS_MISSION_FIELD_SUMMARY)
  @ApiOkResponse({ type: MissionFieldSummaryResponseDto })
  missionFieldSummary(@Param('id') id: string) {
    return this.reportsService.missionFieldSummary(id);
  }

  @Get('mission-fields/:id/trends')
  @RequirePermissions(PermissionCode.REPORTS_MISSION_FIELD_TRENDS)
  @ApiOkResponse({ type: MissionFieldTrendsResponseDto })
  missionFieldTrends(@Param('id') id: string) {
    return this.reportsService.missionFieldTrends(id);
  }

  @Get('mission-fields/:missionFieldId/needs/:needId')
  @RequirePermissions(PermissionCode.REPORTS_MISSION_FIELD_SUMMARY)
  @ApiOkResponse({ type: MissionFieldNeedAnalyticsResponseDto })
  missionFieldNeedAnalytics(
    @Param('missionFieldId') missionFieldId: string,
    @Param('needId') needId: string,
  ) {
    return this.reportsService.missionFieldNeedAnalytics(
      missionFieldId,
      needId,
    );
  }
}
