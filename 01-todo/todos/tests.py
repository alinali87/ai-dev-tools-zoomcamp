from datetime import date, timedelta

from django.test import TestCase
from django.urls import reverse

from .models import Todo


class TodoModelTests(TestCase):
    """Tests for the Todo model"""

    def test_create_todo_with_all_fields(self):
        """Test creating a TODO with all fields"""
        due_date = date.today() + timedelta(days=7)
        todo = Todo.objects.create(
            title="Test TODO", description="Test description", due_date=due_date
        )
        self.assertEqual(todo.title, "Test TODO")
        self.assertEqual(todo.description, "Test description")
        self.assertEqual(todo.due_date, due_date)
        self.assertFalse(todo.resolved)

    def test_todo_string_representation(self):
        """Test that __str__ returns the title"""
        todo = Todo.objects.create(title="My TODO")
        self.assertEqual(str(todo), "My TODO")

    def test_todo_default_values(self):
        """Test that default values are set correctly"""
        todo = Todo.objects.create(title="Simple TODO")
        self.assertFalse(todo.resolved)
        self.assertEqual(todo.description, "")
        self.assertIsNone(todo.due_date)

    def test_todo_ordering(self):
        """Test that TODOs are ordered by creation date (newest first)"""
        todo1 = Todo.objects.create(title="First TODO")
        todo2 = Todo.objects.create(title="Second TODO")
        todo3 = Todo.objects.create(title="Third TODO")

        todos = Todo.objects.all()
        self.assertEqual(todos[0], todo3)
        self.assertEqual(todos[1], todo2)
        self.assertEqual(todos[2], todo1)


class TodoViewTests(TestCase):
    """Tests for TODO views"""

    def test_todo_list_view(self):
        """Test that the list view displays all TODOs"""
        Todo.objects.create(title="TODO 1")
        Todo.objects.create(title="TODO 2")

        response = self.client.get(reverse("todo_list"))
        self.assertEqual(response.status_code, 200)
        self.assertContains(response, "TODO 1")
        self.assertContains(response, "TODO 2")
        self.assertEqual(len(response.context["todos"]), 2)

    def test_todo_list_view_empty(self):
        """Test the list view with no TODOs"""
        response = self.client.get(reverse("todo_list"))
        self.assertEqual(response.status_code, 200)
        self.assertContains(response, "No TODOs yet")

    def test_create_todo_get(self):
        """Test that the create form is displayed"""
        response = self.client.get(reverse("todo_create"))
        self.assertEqual(response.status_code, 200)
        self.assertContains(response, "Create New TODO")

    def test_create_todo_post(self):
        """Test creating a new TODO with valid data"""
        data = {"title": "New TODO", "description": "New description", "due_date": ""}
        response = self.client.post(reverse("todo_create"), data)
        self.assertEqual(response.status_code, 302)
        self.assertEqual(Todo.objects.count(), 1)
        todo = Todo.objects.first()
        self.assertEqual(todo.title, "New TODO")
        self.assertEqual(todo.description, "New description")

    def test_create_todo_with_due_date(self):
        """Test creating a TODO with a due date"""
        due_date = date.today() + timedelta(days=5)
        data = {
            "title": "TODO with date",
            "description": "Description",
            "due_date": due_date.strftime("%Y-%m-%d"),
        }
        response = self.client.post(reverse("todo_create"), data)
        self.assertEqual(response.status_code, 302)
        todo = Todo.objects.first()
        self.assertEqual(todo.due_date, due_date)

    def test_create_todo_minimal_fields(self):
        """Test creating a TODO with only required fields"""
        data = {"title": "Minimal TODO", "description": "", "due_date": ""}
        response = self.client.post(reverse("todo_create"), data)
        self.assertEqual(response.status_code, 302)
        todo = Todo.objects.first()
        self.assertEqual(todo.title, "Minimal TODO")
        self.assertEqual(todo.description, "")
        self.assertIsNone(todo.due_date)

    def test_edit_todo_get(self):
        """Test that the edit form is displayed with existing data"""
        todo = Todo.objects.create(title="Original", description="Original desc")
        response = self.client.get(reverse("todo_edit", args=[todo.pk]))
        self.assertEqual(response.status_code, 200)
        self.assertContains(response, "Edit TODO")
        self.assertContains(response, "Original")
        self.assertContains(response, "Original desc")

    def test_edit_todo_post(self):
        """Test updating a TODO"""
        todo = Todo.objects.create(title="Original", description="Original desc")
        data = {
            "title": "Updated TODO",
            "description": "Updated description",
            "due_date": "",
        }
        response = self.client.post(reverse("todo_edit", args=[todo.pk]), data)
        self.assertEqual(response.status_code, 302)
        todo.refresh_from_db()
        self.assertEqual(todo.title, "Updated TODO")
        self.assertEqual(todo.description, "Updated description")

    def test_delete_todo_get(self):
        """Test that the delete confirmation page is displayed"""
        todo = Todo.objects.create(title="To Delete")
        response = self.client.get(reverse("todo_delete", args=[todo.pk]))
        self.assertEqual(response.status_code, 200)
        self.assertContains(response, "Delete TODO")
        self.assertContains(response, "To Delete")

    def test_delete_todo_post(self):
        """Test deleting a TODO"""
        todo = Todo.objects.create(title="To Delete")
        self.assertEqual(Todo.objects.count(), 1)

        response = self.client.post(reverse("todo_delete", args=[todo.pk]))
        self.assertEqual(response.status_code, 302)
        self.assertEqual(Todo.objects.count(), 0)

    def test_toggle_resolved_status(self):
        """Test marking a TODO as resolved and back to pending"""
        todo = Todo.objects.create(title="Test TODO", resolved=False)

        # Mark as resolved
        response = self.client.post(reverse("todo_toggle_resolved", args=[todo.pk]))
        self.assertEqual(response.status_code, 302)
        todo.refresh_from_db()
        self.assertTrue(todo.resolved)

        # Mark back as pending
        response = self.client.post(reverse("todo_toggle_resolved", args=[todo.pk]))
        self.assertEqual(response.status_code, 302)
        todo.refresh_from_db()
        self.assertFalse(todo.resolved)

    def test_todo_not_found(self):
        """Test accessing a non-existent TODO returns 404"""
        response = self.client.get(reverse("todo_edit", args=[9999]))
        self.assertEqual(response.status_code, 404)


class TodoURLTests(TestCase):
    """Tests for URL routing"""

    def test_todo_list_url_resolves(self):
        """Test that the list URL resolves correctly"""
        url = reverse("todo_list")
        self.assertEqual(url, "/")

    def test_todo_create_url_resolves(self):
        """Test that the create URL resolves correctly"""
        url = reverse("todo_create")
        self.assertEqual(url, "/create/")

    def test_todo_edit_url_resolves(self):
        """Test that the edit URL resolves correctly"""
        url = reverse("todo_edit", args=[1])
        self.assertEqual(url, "/edit/1/")

    def test_todo_delete_url_resolves(self):
        """Test that the delete URL resolves correctly"""
        url = reverse("todo_delete", args=[1])
        self.assertEqual(url, "/delete/1/")

    def test_todo_toggle_url_resolves(self):
        """Test that the toggle URL resolves correctly"""
        url = reverse("todo_toggle_resolved", args=[1])
        self.assertEqual(url, "/toggle/1/")
