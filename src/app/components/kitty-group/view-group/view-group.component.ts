import { Component } from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { HeaderComponent } from '../../header/header.component';
import { CommonService } from '../../../services/common.service';

@Component({
  selector: 'app-view-group',
  imports: [HeaderComponent, RouterLink],
  templateUrl: './view-group.component.html',
  styleUrl: './view-group.component.css'
})
export class ViewGroupComponent {

  group_id: any;
  groupData: any;

  constructor(private service: CommonService, private route: ActivatedRoute) { }

  ngOnInit() {
    this.group_id = this.route.snapshot.queryParamMap.get('group_id');
    this.getBuseSchedule();
  }

  getBuseSchedule() {
    // const formURlData = new URLSearchParams();
    // formURlData.set('id', agentId);
    this.service.get(`group/GroupDetails/${this.group_id}`).subscribe({
      next: (resp: any) => {
        this.groupData = resp.data;
      },
      error: error => {
        console.log(error.message);
      }
    });
  }


}
