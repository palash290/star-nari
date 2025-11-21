import { Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { CommonService } from '../../../../services/common.service';
import { CommonModule } from '@angular/common';

@Component({
  selector: 'app-request-group-list',
  imports: [RouterLink, CommonModule],
  templateUrl: './request-group-list.component.html',
  styleUrl: './request-group-list.component.css'
})
export class RequestGroupListComponent {

  loading: boolean = false;
  data: any;

  constructor(private commonService: CommonService) { }

  ngOnInit() {
    this.getDetails();
  }

  getDetails() {
    this.loading = true;
    this.commonService.get('group/pendingGroups').subscribe({
      next: (resp: any) => {
        this.loading = false;
        this.data = resp.data;
      },
      error: (error) => {
        this.loading = false;
        console.log(error || 'Something went wrong!');
      }
    });
  }


}
