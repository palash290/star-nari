import { Component } from '@angular/core';
import { HeaderComponent } from '../../header/header.component';
import { RouterLink } from '@angular/router';
import { CommonService } from '../../../services/common.service';
import { CommonModule } from '@angular/common';
import { NgxPaginationModule } from 'ngx-pagination';
import { FormsModule } from '@angular/forms';

@Component({
  selector: 'app-group-list',
  imports: [HeaderComponent, RouterLink, FormsModule, CommonModule, NgxPaginationModule],
  templateUrl: './group-list.component.html',
  styleUrl: './group-list.component.css'
})
export class GroupListComponent {

  loading: boolean = false;
  data: any;
  selectedFilter: string = 'all';
  filteredData: any[] = [];
  p: any = 1;
  searchText: string = '';
  isJoined: boolean = false;

  constructor(private commonService: CommonService) { }

  ngOnInit() {
    this.getAllGroups();
  }

  getAllGroups() {
    this.loading = true;
    this.commonService.get('group/getAllGroup').subscribe({
      next: (resp: any) => {
        this.loading = false;
        this.data = resp.data;
        // this.filteredData = resp.data;
        this.filterTable();
        this.isJoined = false;
      },
      error: () => {
        this.loading = false;
        console.log('Something went wrong!');
      }
    });
  }

  getJoinedGroups() {
    this.loading = true;
    this.commonService.get('group/my-groups').subscribe({
      next: (resp: any) => {
        this.loading = false;
        this.data = resp.data;
        // this.filteredData = resp.data;
        this.filterTable();
        this.isJoined = true;
      },
      error: () => {
        this.loading = false;
        console.log('Something went wrong!');
      }
    });
  }


  filterTable() {
    this.p = 1;
    let filtered = this.data;
    // Filter by customer name
    if (this.searchText.trim()) {
      const keyword = this.searchText.trim().toLowerCase();
      filtered = filtered.filter((item: any) =>
        (item.group_name?.toLowerCase().includes(keyword))
      );
    }
    this.filteredData = filtered;
  }

  onFilterChangeEvent(event: Event) {
    this.searchText = '';
    const value = (event.target as HTMLSelectElement).value;
    if (value == 'joined') {
      this.getJoinedGroups()
    }
    if (value == 'all') {
      this.getAllGroups()
    }
    this.onFilterChange(value);
  }


  onFilterChange(value: string) {
    this.selectedFilter = value;

    if (value == 'joined') {
      // ✅ only show joined groups
      this.filteredData = this.data.filter((x: any) => x.pending_request === 2);
    } else {
      // ✅ show all groups
      this.filteredData = this.data;
    }
  }


  followId: any;
  btnLoader: boolean = false;

  toggleFollowCoach(user_id: any) {
    //this.isLike = !this.isLike;
    this.followId = user_id;
    this.btnLoader = true

    const data = {
      group_id: user_id
    }

    this.commonService.post(`group/join`, data).subscribe({
      next: resp => {
        console.log(resp);
        this.btnLoader = false;
        this.getAllGroups();
      },
      error: error => {
        this.btnLoader = false
        console.log(error.message)
      }
    });
  }


}
