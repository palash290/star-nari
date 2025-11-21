import { Component } from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { CommonService } from '../../../services/common.service';
import { CommonModule } from '@angular/common';
import { NgxPaginationModule } from 'ngx-pagination';

@Component({
  selector: 'app-my-groups',
  imports: [RouterLink, CommonModule, NgxPaginationModule],
  templateUrl: './my-groups.component.html',
  styleUrl: './my-groups.component.css'
})
export class MyGroupsComponent {

  userId: any;
  groupData: any;
  p: any = 1;

  constructor(private service: CommonService, private route: ActivatedRoute) { }

  ngOnInit() {
    this.userId = localStorage.getItem('nariId');
    this.getGroupDetails();
  }

  getGroupDetails() {
    this.service.get(`group/pendingGroups`).subscribe({
      next: (resp: any) => {
        this.groupData = resp.data;
      },
      error: error => {
        console.log(error.message);
      }
    });
  }

  
}
