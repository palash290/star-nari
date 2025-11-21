import { Component, ElementRef, EventEmitter, Output, ViewChild } from '@angular/core';
import { CommonService } from '../../services/common.service';
import { NzMessageService } from 'ng-zorro-antd/message';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { StoryViewerComponent } from '../story-viewer/story-viewer.component';

declare var bootstrap: any;

@Component({
  selector: 'app-upload-story',
  imports: [CommonModule, FormsModule, StoryViewerComponent],
  templateUrl: './upload-story.component.html',
  styleUrl: './upload-story.component.css'
})
export class UploadStoryComponent {

  selectedFile!: any;
  profileImg: string | ArrayBuffer | null = null;
  loading: boolean = false;
  @ViewChild('closeModal') closeModal!: ElementRef;
  @ViewChild('closeModalAdd') closeModalAdd!: ElementRef;
  postStatus: any = 'EVERYONE';
  previewUrl: any = null;
  previewType: 'IMAGE' | 'VIDEO' | null = null;
  caption: any;
  thumbnail: any;
  video_duration: any;
  myStories: any;
  profile_image: any;

  constructor(private service: CommonService, private toastr: NzMessageService) { }

  ngOnInit() {
    this.profile_image = localStorage.getItem('nariImg');
    this.getDetails();
  }

  getDetails() {
    this.service.get('post/getMyStories').subscribe({
      next: (resp: any) => {
        const users = resp.data;

        this.stories = users.map((user: any) => ({
          full_name: user.full_name,
          profile_image: user.profile_image,
          
          media: user.stories.map((s: any) => ({
            type: s.media_type,
            url: s.media_type == 'IMAGE' ? s.image : s.video,
            thumbnail: s.thumbnail,
            duration: s.video_duration ? s.video_duration : 5,
            post_id: s.post_id,
            created_at: s.created_at,
          }))
        }));
      },
      error: (err) => console.log(err),
    });
  }

  onFileSelected(event: any) {
    if (event.target.files.length > 0) {
      this.selectedFile = event.target.files[0];
      const file = this.selectedFile;

      const fileType = file.type;

      // ✅ IMAGE preview remains same
      if (fileType.startsWith('image')) {
        const reader = new FileReader();
        reader.onload = () => {
          this.previewUrl = reader.result;
          this.previewType = 'IMAGE';

          this.closeModal.nativeElement.click();
          this.openModal();
        };
        reader.readAsDataURL(file);
      }

      // ✅ VIDEO duration check
      else if (fileType.startsWith('video')) {
        const video = document.createElement('video');
        video.src = URL.createObjectURL(file);

        video.onloadedmetadata = () => {
          const duration = video.duration; // in seconds
          this.video_duration = duration;

          if (duration > 30) {
            this.toastr.error("Video must be 30 seconds or less.");
            this.selectedFile = null;
            event.target.value = null; // reset input
            return;
          }

          // ✅ Generate video thumbnail
          this.generateThumbnail(video);

          // ✅ Video OK → preview & open modal
          const reader = new FileReader();
          reader.onload = () => {
            this.previewUrl = reader.result;
            this.previewType = 'VIDEO';

            this.closeModal.nativeElement.click();
            this.openModal();
          };
          reader.readAsDataURL(file);
        };
      }

      else {
        this.toastr.error("Unsupported file type.");
        this.selectedFile = null;
      }
    }
  }

  openModal() {
    const modalElement = document.getElementById('ct_create_new_post1');
    if (modalElement) {
      const modal = new bootstrap.Modal(modalElement);
      modal.show();
    }
  }

  onSubmit() {
    this.loading = true;

    const trimmedMessage = this.caption?.trim();
    if (trimmedMessage === '') {
      return;
    }

    const file = this.selectedFile;
    const fileType = file?.type || '';

    const formData = new FormData();

    let mediaType = '';
    let formField = '';

    // ✅ Determine media type + field name
    if (fileType.startsWith('image')) {
      mediaType = 'IMAGE';
      formField = 'images';
    }
    else if (fileType.startsWith('video')) {
      mediaType = 'VIDEO';
      formField = 'video';
    }
    else {
      this.toastr.error("Unsupported file type.");
      this.loading = false;
      return;
    }

    // ✅ Append main media file
    formData.append(formField, file);

    // ✅ Append caption & type
    formData.append('caption', this.caption || '');
    formData.append('media_type', mediaType);
    formData.append('audience', this.postStatus);
    formData.append('is_story', 'true');

    // ✅ Append video duration (if available)
    if (fileType.startsWith('video')) {
      formData.append('video_duration', this.video_duration?.toString() || '0');

      if (this.thumbnail) {
        const thumbBlob = this.dataURItoBlob(this.thumbnail);
        formData.append('thumbnail', thumbBlob, 'thumbnail.jpg');
      }
    }

    // ✅ Send API request
    this.service.post('post', formData).subscribe({
      next: (res: any) => {
        this.loading = false;
        this.toastr.success(res.message);
        this.closeModalAdd.nativeElement.click();
        this.onChildButtonClick(); // to refresh parent feed
        this.getDetails();
      },
      error: (err) => {
        this.loading = false;
        console.error('Upload failed:', err);
      }
    });
  }

  dataURItoBlob(dataURI: string) {
    const byteString = atob(dataURI.split(',')[1]);
    const mimeString = dataURI.split(',')[0].split(':')[1].split(';')[0];

    const ab = new ArrayBuffer(byteString.length);
    const ia = new Uint8Array(ab);

    for (let i = 0; i < byteString.length; i++) {
      ia[i] = byteString.charCodeAt(i);
    }

    return new Blob([ab], { type: mimeString });
  }

  generateThumbnail(video: HTMLVideoElement) {
    const canvas = document.createElement('canvas');

    // Thumbnail size (adjust if needed)
    canvas.width = 400;
    canvas.height = 250;

    const ctx = canvas.getContext('2d');

    // Seek video to 1 second or mid point
    video.currentTime = Math.min(1, video.duration / 2);

    video.onseeked = () => {
      ctx!.drawImage(video, 0, 0, canvas.width, canvas.height);

      // ✅ Image Base64 thumbnail
      this.thumbnail = canvas.toDataURL('image/jpeg', 0.8);

      console.log("✅ Thumbnail Generated:", this.thumbnail);
    };
  }

  @Output() childButtonClicked = new EventEmitter<void>();

  onChildButtonClick() {
    this.childButtonClicked.emit();
  }





  activeIndex: number | null = null;

  stories: any;

  openStory() {
    this.activeIndex = 0;
  }

  closeViewer() {
    this.activeIndex = null;
  }

}
