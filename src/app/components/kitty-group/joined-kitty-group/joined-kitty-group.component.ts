import { CommonModule } from '@angular/common';
import { Component } from '@angular/core';
import { HeaderComponent } from '../../header/header.component';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { CommonService } from '../../../services/common.service';
import { AddPostComponent } from '../../home/add-post/add-post.component';
import { FormsModule } from '@angular/forms';
import { Location } from '@angular/common';
import { ModalService } from '../../../services/modal.service';

@Component({
  selector: 'app-joined-kitty-group',
  imports: [CommonModule, HeaderComponent, RouterLink, AddPostComponent, FormsModule],
  templateUrl: './joined-kitty-group.component.html',
  styleUrl: './joined-kitty-group.component.css'
})
export class JoinedKittyGroupComponent {

  group_id: any;
  groupData: any;
  loading: boolean = false;
  feedData: any;
  userId: any;
  isEdit: any;
  groupMembers: any;

  constructor(private service: CommonService, private route: ActivatedRoute, private router: Router, private location: Location, private modalService: ModalService) { }

  ngOnInit() {
    this.group_id = this.route.snapshot.queryParamMap.get('group_id');
    this.isEdit = this.route.snapshot.queryParamMap.get('isEdit');
    this.userId = localStorage.getItem('nariId');
    this.getGroupDetails();
  }

  getGroupDetails() {
    this.service.get(`group/GroupDetails/${this.group_id}`).subscribe({
      next: (resp: any) => {
        this.groupData = resp.data;
      },
      error: error => {
        console.log(error.message);
      }
    });
  }

  openCreatePostModal(): void {
    this.modalService.openCreatePostModal();
  }

  getGroupMembers() {
    this.loading = true;
    this.service.get(`group/getTeamMember/${this.group_id}`).subscribe({
      next: (resp: any) => {
        this.loading = false;
        this.groupMembers = resp.data;
      },
      error: (error) => {
        this.loading = false;
        console.log(error || 'Something went wrong!');
      }
    });
  }

  btnLoader: boolean = false;
  followId: any;

  toggleFollow(user_id: any) {
    this.followId = user_id;
    this.btnLoader = true

    this.service.patch(`user/follow/${user_id}`, null).subscribe({
      next: resp => {
        console.log(resp);
        this.btnLoader = false;
        this.getGroupMembers();
      },
      error: error => {
        this.btnLoader = false
        console.log(error.message)
      }
    });
  }

  leaveGroup(group_id: any) {
    this.service.delete(`group/leave-group/${group_id}`).subscribe({
      next: resp => {
        console.log(resp);
        this.btnLoader = false;
        this.router.navigateByUrl('/main/kitty-groups');
      },
      error: error => {
        this.btnLoader = false
        console.log(error.message)
      }
    });
  }

  createChatRoom(group_id: any, chat_id: any) {
    const data = {
      "type": "group",
      "group_id": group_id
    }

    this.loading = true
    this.service.post(`chat/createChat`, data).subscribe({
      next: (resp: any) => {
        // debugger
        this.loading = false;
        // this.router.navigate(['/main/chats'], {
        //   queryParams: { userId: resp.data.chat_id }
        // });
        if (resp.data.chat_id) {
          this.router.navigate(['/main/chats'], {
            queryParams: { userId: resp.data.chat_id }
          });
        } else {
          this.router.navigate(['/main/chats'], {
            queryParams: { userId: resp.data.id }
          });
        }
      },
      error: error => {
        this.loading = false
      }
    });
  }

  getFeedDetails() {
    this.loading = true;
    this.service.get(`post/feed?group_id=${this.group_id}`).subscribe({
      next: (resp: any) => {
        this.loading = false;
        this.feedData = resp.data;
      },
      error: (error) => {
        this.loading = false;
        console.log(error || 'Something went wrong!');
      }
    });
  }

  goToProfile(userId: any) {
    this.router.navigate(['/main/my-profile'], {
      queryParams: { userId: userId }
    });
  }


  likeLoading: Record<string, boolean> = {};

  toggleLike(feed: any) {
    // prevent double clicks
    if (this.likeLoading[feed.post_id]) return;
    this.likeLoading[feed.post_id] = true;

    // normalize current state (works for 0/1 or boolean)
    const wasLiked = !!Number(feed.is_liked);
    const oldLikes = Number(feed.total_likes) || 0;

    // compute new state
    const newLiked = !wasLiked;
    const newLikes = newLiked ? oldLikes + 1 : Math.max(0, oldLikes - 1);

    // Optimistically update UI
    feed.is_liked = newLiked ? 1 : 0;
    feed.total_likes = newLikes;

    const payLoad = { post_id: String(feed.post_id) };

    this.service.patch(`post/like`, payLoad).subscribe({
      next: (resp: any) => {
        // if API returns canonical like state, sync it:
        if (resp && resp.data && typeof resp.data.is_liked !== 'undefined') {
          feed.is_liked = Number(resp.data.is_liked);
        }
        if (resp && resp.data && typeof resp.data.total_likes !== 'undefined') {
          feed.total_likes = Number(resp.data.total_likes);
        }

        this.likeLoading[feed.post_id] = false;
      },
      error: () => {
        // revert UI on error
        feed.is_liked = wasLiked ? 1 : 0;
        feed.total_likes = oldLikes;
        this.likeLoading[feed.post_id] = false;
      }
    });
  }

  currentOpenCommentBoxId: number | null = null;
  showCmt: { [key: string]: boolean } = {};
  commentText: any;
  postComments: any[] = [];
  commentsToShow: { [key: number]: number } = {};
  readonly defaultCommentsCount = 3;
  cmtBtnLoader: boolean = false;
  shortTextLength: number = 170;
  replyingTo: number | null = null;
  nestCmtText: any;
  expandedComments: { [key: number]: boolean } = {};
  isLoadingReplies: { [key: number]: boolean } = {};
  replies: { [key: number]: any[] } = {};

  getPostComments(postId: any) {
    this.service.get(`comment/${postId}`).subscribe({
      next: (resp: any) => {
        this.postComments = resp.data?.map((item: any) => ({ ...item, isExpanded: false }));
        this.commentsToShow[postId] = this.defaultCommentsCount;
      },
      error: error => {
        console.log(error.message)
      }
    });
  }

  toggleCommentBox(id: number): void {
    if (this.currentOpenCommentBoxId == id) {
      this.commentText = '';
      this.showCmt[id] = !this.showCmt[id];
      if (!this.showCmt[id]) {
        this.currentOpenCommentBoxId = null;
      }
    } else {
      this.showCmt[this.currentOpenCommentBoxId || -1] = false;
      this.currentOpenCommentBoxId = id;
      this.showCmt[id] = true;
      this.getPostComments(id);
      this.commentText = '';
    }
  }

  addComment(feed: any) {
    if (this.cmtBtnLoader) {
      return; // Prevent multiple submissions
    }
    const trimmedMessage = this.commentText?.trim();
    if (trimmedMessage === '') {
      return;
    }

    if (feed.total_comments >= 0) {
      feed.total_comments++;
    }

    const payLoad = {
      post_id: feed.post_id.toString(),
      body: this.commentText.toString()
    };

    this.cmtBtnLoader = true;
    this.service.post(`comment`, payLoad).subscribe({
      next: (response: any) => {
        console.log(response)
        this.commentText = '';
        this.getPostComments(feed.post_id);
        this.cmtBtnLoader = false;
      },
      error: (error) => {
        console.error('Upload error', error);
        this.cmtBtnLoader = false;
      }
    });
  }

  addNestedComment(feed: any) {
    if (this.cmtBtnLoader) {
      return; // Prevent multiple submissions
    }
    const trimmedMessage = this.nestCmtText?.trim();
    if (trimmedMessage === '') {
      return;
    }

    if (feed.total_comments >= 0) {
      feed.total_comments++;
    }

    let payLoad: any = {
      post_id: feed.post_id.toString(),
      body: this.nestCmtText.toString(),
      parent_comment_id: feed.comment_id.toString()
    };

    this.cmtBtnLoader = true;
    this.service.post(`comment`, payLoad).subscribe({
      next: (response: any) => {
        console.log(response)
        this.nestCmtText = '';
        // this.toggleReplies(feed.comment_id);
        this.loadReplies(feed.comment_id);
        this.expandedComments[feed.comment_id] = true; // keep replies open

        this.cmtBtnLoader = false;
      },
      error: (error) => {
        console.error('Upload error', error);
        this.cmtBtnLoader = false;
      }
    });
  }

  loadReplies(commentId: number) {
    this.isLoadingReplies[commentId] = true;

    this.service.get(`comment/nested/${commentId}`).subscribe({
      next: (resp: any) => {
        this.isLoadingReplies[commentId] = false;
        this.replies[commentId] = resp.data || [];
      },
      error: (error) => {
        this.isLoadingReplies[commentId] = false;
        console.error('Error fetching replies:', error);
      }
    });
  }

  toggleReplies(commentId: any) {
    this.expandedComments[commentId] = !this.expandedComments[commentId];

    if (this.expandedComments[commentId]) {
      this.loadReplies(commentId);
    }
  }

  toggleReply(commentId: number) {
    this.replyingTo = this.replyingTo === commentId ? null : commentId;
  }

  toggleCommentText(index: number): void {
    this.postComments[index].isExpanded = !this.postComments[index].isExpanded;
  }

  shouldShowLoadMore(id: number): boolean {
    return this.postComments && this.postComments?.length > this.commentsToShow[id];
  }

  toggleContent(index: number): void {
    this.feedData[index].isExpanded = !this.feedData[index].isExpanded;
  }

  shouldShowReadMore(text: string): boolean {
    return text?.length > this.shortTextLength;
  }

  btnLoaderCmt: boolean = false;
  deleteId: any;
  deletePostId: any;

  deleteComment(cmtId: any, item: any) {
    if (item.total_comments >= 0) {
      item.total_comments--;
    }
    this.deleteId = cmtId;
    this.btnLoaderCmt = true;
    this.service.delete(`comment/${cmtId}`).subscribe({
      next: resp => {
        this.getPostComments(item.post_id);
        this.btnLoaderCmt = false;
      },
      error: error => {
        console.log(error.message);
        this.btnLoaderCmt = false;
      }
    });
  }

  deleteNestedComment(cmtId: any, nestedCmtId: any) {

    this.deleteId = nestedCmtId;
    this.btnLoaderCmt = true;
    this.service.delete(`comment/${nestedCmtId}`).subscribe({
      next: resp => {
        this.loadReplies(cmtId);
        this.btnLoaderCmt = false;
      },
      error: error => {
        console.log(error.message);
        this.btnLoaderCmt = false;
      }
    });
  }

  loadMoreComments(id: number): void {
    this.commentsToShow[id] += 2;
  }

  backClicked() {
    this.location.back();
  }


}