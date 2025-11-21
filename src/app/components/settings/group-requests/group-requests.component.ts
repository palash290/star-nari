import { Component } from '@angular/core';
import { CommonService } from '../../../services/common.service';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { CommonModule } from '@angular/common';
import { NzMessageService } from 'ng-zorro-antd/message';

@Component({
  selector: 'app-group-requests',
  imports: [RouterLink, CommonModule],
  templateUrl: './group-requests.component.html',
  styleUrl: './group-requests.component.css'
})
export class GroupRequestsComponent {

  group_id: any;
  data: any;

  constructor(private service: CommonService, private route: ActivatedRoute, private toastr: NzMessageService) { }

  ngOnInit() {
    this.group_id = this.route.snapshot.queryParamMap.get('group_id');
    this.getBuseSchedule();
  }

  getBuseSchedule() {
    // const formURlData = new URLSearchParams();
    // formURlData.set('id', agentId);
    this.service.get(`group/getAllRequest/${this.group_id}`).subscribe({
      next: (resp: any) => {
        this.data = resp.data;
      },
      error: error => {
        console.log(error.message);
      }
    });
  }

  loading: boolean = false;

  accept(gData: any) {
    this.loading = true
    const data = {
      group_id: gData.group_id,
      user_id: gData.user_id,
      action: "accept"
    }
    this.service.post(`group/Admin-approved`, data).subscribe({
      next: (resp: any) => {
        this.toastr.success(resp.message)
        this.loading = false;
        this.getBuseSchedule();
      },
      error: error => {
        this.loading = false
        console.log(error.message)
      }
    });
  }

  reject(gData: any) {
    this.loading = true
    const data = {
      group_id: gData.group_id,
      user_id: gData.user_id,
      action: "reject"
    }
    this.service.post(`group/Admin-approved`, data).subscribe({
      next: resp => {
        console.log(resp);
        this.loading = false;
        this.getBuseSchedule();
      },
      error: error => {
        this.loading = false
        console.log(error.message)
      }
    });
  }


}
