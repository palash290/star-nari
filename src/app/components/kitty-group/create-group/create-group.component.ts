import { Component } from '@angular/core';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { HeaderComponent } from '../../header/header.component';
import { CommonModule } from '@angular/common';
import { FormControl, FormGroup, FormsModule, ReactiveFormsModule, Validators } from '@angular/forms';
import { CommonService } from '../../../services/common.service';
import { NzMessageService } from 'ng-zorro-antd/message';
import { Location } from '@angular/common';

@Component({
  selector: 'app-create-group',
  imports: [HeaderComponent, RouterLink, CommonModule, FormsModule, ReactiveFormsModule],
  templateUrl: './create-group.component.html',
  styleUrl: './create-group.component.css'
})
export class CreateGroupComponent {

  profileForm!: FormGroup;
  userDet: any;
  userEmail: any;
  first_name: any;
  phone: any;
  loading: boolean = false;
  profileImg: string | ArrayBuffer | null = null;
  pattern1 = "^[0-9_-]{8,15}";
  selectedFile!: File | any;
  group_id: any;

  constructor(private service: CommonService, private toastr: NzMessageService, private router: Router, private route: ActivatedRoute, private location: Location) { }

  ngOnInit() {
    this.group_id = this.route.snapshot.queryParamMap.get('group_id');
    this.initForm();
    if (this.group_id) {
      this.getDetails();
    }
    //this.loadUserProfile();
  }

  initForm() {
    this.profileForm = new FormGroup({
      name: new FormControl('', Validators.required),
      about: new FormControl('', Validators.required),
      membersNum: new FormControl('', [
        Validators.required,
        Validators.pattern(/^[+]?\d+(\.\d+)?$/),
        Validators.min(0.01)
      ]),
      location: new FormControl('', Validators.required),
      amount: new FormControl('', [
        Validators.required,
        Validators.pattern(/^[+]?\d+(\.\d+)?$/),
        Validators.min(0.01)
      ])
    });
  }

  getDetails() {
    this.service.get(`group/GroupDetails/${this.group_id}`).subscribe({
      next: (resp: any) => {
        this.profileForm.patchValue({
          name: resp.data.group_name,
          about: resp.data.about,
          membersNum: resp.data.max_members,
          location: resp.data.location,
          amount: resp.data.contribution_amount,
        });
        this.profileImg = resp.data.group_photo;
      },
      error: (error) => {
        console.log(error || 'Something went wrong!');
      }
    });
  }

  loadUserProfile() {
    this.service.get('get-profile').subscribe({
      next: (resp: any) => {
        this.userEmail = resp.user.email;
        this.first_name = resp.user.name;
        this.phone = resp.user.phone_number;
        this.profileImg = resp.user.profile_image;
        this.profileForm.patchValue({
          name: this.first_name,
          phone: this.phone,
          email: this.userEmail
        });

      },
      error: (error) => {
        console.log(error.message);
      }
    });
  }

  onSubmit() {
    this.profileForm.markAllAsTouched();

    const name = this.profileForm.value.name?.trim();
    // const membersNum = this.profileForm.value.membersNum?.trim();
    const about = this.profileForm.value.about?.trim();
    const location = this.profileForm.value.location?.trim();
    // const amount = this.profileForm.value.amount?.trim();

    if (!name || !about || !location) {
      return;
    }

    if (this.profileForm.valid) {
      this.loading = true;
      const formURlData = new FormData();
      formURlData.append('group_name', this.profileForm.value.name);
      formURlData.append('max_members', this.profileForm.value.membersNum);
      formURlData.append('about', this.profileForm.value.about);
      formURlData.append('location', this.profileForm.value.location);
      formURlData.append('contribution_amount', this.profileForm.value.amount);

      // if (this.group_id) {
      //   formURlData.append('group_id', this.group_id);
      // }
      if (this.selectedFile) {
        formURlData.append('image', this.selectedFile);
      }

      this.service.post(this.group_id ? `group/editGroup/${this.group_id}` : 'group/createGroup', formURlData).subscribe({
        next: (resp: any) => {
          if (resp.success == true) {
            this.toastr.success(resp.message);
            this.loading = false;
            this.router.navigateByUrl('/main/kitty-groups');
            // this.loadUserProfile();
          } else {
            this.toastr.warning(resp.message);
            this.loading = false;
            // this.loadUserProfile();
          }
        },
        error: (error) => {
          this.toastr.warning('Something went wrong.');
          console.log(error.message);
          this.loading = false;
        }
      });
    } else {
      //this.loading = false;
      this.toastr.warning('Please check all the fields!');
    }
  }

  onFileSelected(event: any) {
    if (event.target.files.length > 0) {
      this.selectedFile = event.target.files[0];

      const reader = new FileReader();
      reader.onload = () => {

        this.profileImg = reader.result;

      };
      reader.readAsDataURL(this.selectedFile);
    }
  }

  removeImage() {
    this.profileImg = null;
    this.selectedFile = null;
  }

    backClicked() {
    this.location.back();
  }


}
